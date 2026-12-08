using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UltimateShinyDex.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddOriginalHuntPhasePokemon : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OriginalForm",
                table: "HuntPhases",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OriginalGender",
                table: "HuntPhases",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OriginalPokemon",
                table: "HuntPhases",
                type: "nvarchar(max)",
                nullable: true);

                migrationBuilder.Sql(@"
    UPDATE hp
    SET
        hp.OriginalPokemon = s.Pokemon,
        hp.OriginalForm = s.Form,
        hp.OriginalGender = s.Gender
    FROM HuntPhases hp
    INNER JOIN Shinies s
        ON hp.FoundShinyId = s.Id
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "OriginalForm",
                table: "HuntPhases");

            migrationBuilder.DropColumn(
                name: "OriginalGender",
                table: "HuntPhases");

            migrationBuilder.DropColumn(
                name: "OriginalPokemon",
                table: "HuntPhases");
        }
    }
}
