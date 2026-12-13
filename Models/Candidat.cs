namespace Forsati.Models;

public class Candidat
{
    public int UtilisateurId { get; set; }
    public Utilisateur Utilisateur { get; set; } = null!;
    public string Nom { get; set; } = string.Empty;
    public string Prenom { get; set; } = string.Empty;
    public string Telephone { get; set; } = string.Empty;
    public string Ville { get; set; } = string.Empty;
    public string Domaine { get; set; } = string.Empty;
    public string Presentation { get; set; } = string.Empty;
    public string Cv { get; set; } = string.Empty;
    public ICollection<Candidature> Candidatures { get; set; } = new List<Candidature>();
}
