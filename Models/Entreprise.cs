namespace Forsati.Models;

public class Entreprise
{
    public int UtilisateurId { get; set; }
    public Utilisateur Utilisateur { get; set; } = null!;
    public string NomEntreprise { get; set; } = string.Empty;
    public string Domaine { get; set; } = string.Empty;
    public string Ville { get; set; } = string.Empty;
    public string Telephone { get; set; } = string.Empty;
    public string Presentation { get; set; } = string.Empty;
    public ICollection<Offre> Offres { get; set; } = new List<Offre>();
    public ICollection<Candidature> Candidatures { get; set; } = new List<Candidature>();
}
