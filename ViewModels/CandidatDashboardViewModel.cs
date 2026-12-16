using Forsati.Models;

namespace Forsati.ViewModels;

public class CandidatDashboardViewModel
{
    public string Nom { get; set; } = string.Empty;
    public string Prenom { get; set; } = string.Empty;

    public bool ProfilExiste { get; set; }
    public bool CvDepose { get; set; }

    public List<CandidatureDashboardViewModel> Candidatures
        { get; set; } = new();

    public int TotalCandidatures => Candidatures.Count;

    public int EnAttente => Candidatures.Count(c =>
        c.Statut == StatutCandidature.EN_ATTENTE);

    public int Acceptees => Candidatures.Count(c =>
        c.Statut == StatutCandidature.ACCEPTEE);

    public int Refusees => Candidatures.Count(c =>
        c.Statut == StatutCandidature.REFUSEE);
}

public class CandidatureDashboardViewModel
{
    public int IdCandidature { get; set; }
    public string TitreOffre { get; set; } = string.Empty;
    public string NomEntreprise { get; set; } = string.Empty;
    public DateTime DateCandidature { get; set; }
    public StatutCandidature Statut { get; set; }
}