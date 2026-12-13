namespace Forsati.Models;

public class Offre
{
    public int IdOffre { get; set; }
    public string Titre { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Missions { get; set; } = string.Empty;
    public string ProfilRecherche { get; set; } = string.Empty;
    public string Domaine { get; set; } = string.Empty;
    public string Ville { get; set; } = string.Empty;
    public TypeContrat TypeContrat { get; set; }
    public DateTime DatePublication { get; set; } = DateTime.UtcNow;
    public StatutOffre Statut { get; set; } = StatutOffre.PUBLIEE;

    public int EntrepriseId { get; set; }
    public Entreprise Entreprise { get; set; } = null!;

    public ICollection<Candidature> Candidatures { get; set; } = new List<Candidature>();
}
