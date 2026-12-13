namespace Forsati.Models;

public class Candidature
{
    public int IdCandidature { get; set; }
    public DateTime DateCandidature { get; set; } = DateTime.UtcNow;
    public string Cv { get; set; } = string.Empty;
    public StatutCandidature Statut { get; set; } = StatutCandidature.EN_ATTENTE;

    public int CandidatId { get; set; }
    public Candidat Candidat { get; set; } = null!;

    public int OffreId { get; set; }
    public Offre Offre { get; set; } = null!;

    public int EntrepriseId { get; set; }
    public Entreprise Entreprise { get; set; } = null!;
}
