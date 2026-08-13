using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace worker.Migrations
{
    /// <inheritdoc />
    public partial class AddUserTt2Tokens : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "tt2api_token_encrypted",
                table: "users");

            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "clans",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "user_tt2tokens",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    token_encrypted = table.Column<string>(type: "text", nullable: false),
                    player_code = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false, defaultValueSql: "NOW()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_user_tt2tokens", x => x.id);
                    table.ForeignKey(
                        name: "fk_user_tt2tokens_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_user_tt2tokens_user_id",
                table: "user_tt2tokens",
                column: "user_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_tt2tokens");

            migrationBuilder.DropColumn(
                name: "name",
                table: "clans");

            migrationBuilder.AddColumn<string>(
                name: "tt2api_token_encrypted",
                table: "users",
                type: "text",
                nullable: true);
        }
    }
}
