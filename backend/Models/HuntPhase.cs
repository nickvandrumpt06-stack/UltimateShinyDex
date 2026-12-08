using System.Text.Json.Serialization;

namespace UltimateShinyDex.Api.Models
{
    public class HuntPhase
    {
        public int Id { get; set; }

        public int HuntId { get; set; }

        [JsonIgnore]
        public Hunt? Hunt { get; set; }

        public int PhaseNumber { get; set; }

        public int? Encounters { get; set; }

        public int? FoundShinyId { get; set; }

        public Shiny? FoundShiny { get; set; }

        public string? OriginalPokemon { get; set; }

        public string? OriginalForm { get; set; }

        public string? OriginalGender { get; set; }

        public bool WasTarget { get; set; }

        public DateTime CompletedAt { get; set; }
            = DateTime.UtcNow;
    }
}