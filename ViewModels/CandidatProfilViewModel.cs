using System.ComponentModel.DataAnnotations;

namespace Forsati.ViewModels;

public class CandidatProfilViewModel
{
    [Required(ErrorMessage = "Le prénom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le prénom ne doit pas dépasser {1} caractères.")]
    [Display(Name = "Prénom")]
    public string Prenom { get; set; } = string.Empty;

    [Required(ErrorMessage = "Le nom est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le nom ne doit pas dépasser {1} caractères.")]
    [Display(Name = "Nom")]
    public string Nom { get; set; } = string.Empty;

    [StringLength(30, ErrorMessage = "Le téléphone ne doit pas dépasser {1} caractères.")]
    [RegularExpression(@"^[0-9+()\-.\s]*$", ErrorMessage = "Le téléphone contient des caractères non autorisés.")]
    [Display(Name = "Téléphone")]
    public string? Telephone { get; set; }

    [StringLength(100, ErrorMessage = "La ville ne doit pas dépasser {1} caractères.")]
    [Display(Name = "Ville")]
    public string? Ville { get; set; }

    [StringLength(100, ErrorMessage = "Le domaine ne doit pas dépasser {1} caractères.")]
    [Display(Name = "Domaine")]
    public string? Domaine { get; set; }

    [StringLength(2000, ErrorMessage = "La présentation ne doit pas dépasser {1} caractères.")]
    [Display(Name = "Présentation")]
    public string? Presentation { get; set; }
}