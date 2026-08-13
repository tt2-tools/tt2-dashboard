export interface Tt2Token {
  id: string
  preview: string
  player_code: string | null
}

export interface Me {
  id: string
  discord_username: string
  avatar_url: string | null
  tt2_tokens: Tt2Token[]
}
