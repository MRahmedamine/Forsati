namespace Forsati.Models;

public class Utilisateur
{
    public int IdUtilisateur { get; set; }
    public string Email { get; set; } = string.Empty;
    public string MotDePasse { get; set; } = string.Empty;
    public string Role { get; set; } = RoleNames.Candidat;
    public StatutCompte StatutCompte { get; set; } = StatutCompte.ACTIF;

    public Entreprise? Entreprise { get; set; }
    public Candidat? Candidat { get; set; }
}
