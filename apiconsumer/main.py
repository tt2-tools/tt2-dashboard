import json
import os
import threading
import time
from typing import Any, cast

import redis
import requests
import socketio

API_APP_TOKEN = os.environ.get("API_APP_TOKEN")
redis_host = os.environ.get("REDIS_HOST", "redis")

TOKENS = os.environ.get("TOKENS", "").split(",")
BANNED_EVENT = ["connected"]
QUEUE_NAME = "api_event"
PLAYER_DATA_REQUEST_QUEUE_NAME = "player_data_requests"

# GameHive's REST endpoints (like /player/data) only accept requests from an
# "Application" that currently holds a live socket.io connection — a plain
# HTTP client with just the API-Authenticate header gets rejected with
# "Application not connected!". So this call has to happen from this process,
# which is the one holding that connection, not from the api service.
PLAYER_DATA_PROPERTIES = [
    "max_stage", "player_code", "country_code", "crafting_shards_spent", "raid_wildcard_count",
    "additive_relic_multiplier", "relics_received", "relics_spent", "summon_level", "name",
    "total_tournaments", "undisputed_count", "titan_points", "total_raid_player_xp", "player_raid_level",
    "total_card_level", "equipment_set_count", "total_pet_levels", "total_skill_points",
    "total_helper_weapons", "total_clan_scrolls", "challenge_tournaments_participation",
    "challenge_tournaments_undisputed_count", "current_world_id", "clan_code", "clan_name", "role",
    "weekly_ticket_count", "titan_cards", "boosted_cards", "raid_research_tree", "raid_research_bonuses",
    "gemstone_research_tree_raid_bonuses", "gemstone_currency", "gemstone_research_points",
    "gemstone_num_pulls", "loyalty_level", "daily_raid_tickets", "previous_rank", "artifacts",
    "seasonal_relics_received", "seasonal_relics_spent", "seasonal_relic_multiplier", "seasonal_artifacts",
    "cards", "pets", "badge_count", "hero_weapon", "clan_scroll", "skill_tree", "equipment_set",
]

r = redis.Redis(host=redis_host, port=6379, decode_responses=True)
sio = socketio.Client(logger=False, engineio_logger=False)


def process_player_data_requests():
    while True:
        entry = r.rpop(PLAYER_DATA_REQUEST_QUEUE_NAME)
        if entry is None:
            time.sleep(1)
            continue

        req = json.loads(entry)
        try:
            response = requests.post(
                url="https://tt2-public.gamehivegames.com/player/data",
                headers={
                    "API-Authenticate": API_APP_TOKEN,
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                },
                json={"player_token": req["player_token"], "properties": PLAYER_DATA_PROPERTIES},
            )
            print(
                f"[player_data] token_id={req.get('token_id')} status={response.status_code} "
                f"headers={dict(response.headers)} body={response.text}"
            )
            player_data = response.json()
        except Exception as e:
            print(f"[player_data] token_id={req.get('token_id')} request failed: {e}")
            player_data = {"_error": {"message": str(e)}}

        task = json.dumps({
            "event_name": "player_data",
            "data": {"token_id": req.get("token_id"), "player": player_data},
        })
        r.lpush(QUEUE_NAME, task)


@sio.event(namespace="/raid")
def connect():
    print("Connected")
    response = requests.post(
        url="https://tt2-public.gamehivegames.com/raid/subscribe",
        headers={
            "API-Authenticate": API_APP_TOKEN,
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
        json=cast(dict[str, Any], {"player_tokens": TOKENS}),
    )
    if not response.ok:
        print("Failled to subscribe")
        print(response.text)
    else:
        res = response.json()
        print(res)


@sio.on(event="*", namespace="/raid")
def log(event_name, data=None):
    if event_name in BANNED_EVENT:
        return

    task = json.dumps({"event_name": event_name, "data": data})
    r.lpush(QUEUE_NAME, task)


@sio.event(namespace="/raid")
def connect_error(data):
    print(f"❌ Connection failed! Reason: {data}")


@sio.event(namespace="/raid")
def disconnect(reason):
    print(f"🔌 Disconnected! Reason: {reason}")


try:
    sio.connect(
        url="https://tt2-public.gamehivegames.com",
        socketio_path="/api/socket.io",
        transports=["websocket"],
        headers={"API-Authenticate": API_APP_TOKEN},
        # /player/data requires the app to be logged on the /player namespace too,
        # separate from /raid (per GameHive's docs) — without it every call fails
        # with "Application not connected!" regardless of who makes the request.
        namespaces=["/raid", "/player"],
    )
    threading.Thread(target=process_player_data_requests, daemon=True).start()
    sio.wait()
except Exception as e:
    print(f"Error during runtime: {e}")
