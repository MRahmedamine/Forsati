using System.Security.Claims;
using System.Text;
using Forsati.Data;
using Forsati.Models;
using Forsati.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Forsati.Controllers;

[Authorize(Roles = Role.Candidat)]
public class CandidatController : Controller
{
    private readonly ForsatiDbContext _context;
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<CandidatController> _logger;

    private const long TailleMaxCv = 5 * 1024 * 1024;

    public CandidatController(
        ForsatiDbContext context,
        IWebHostEnvironment environment,
        ILogger<CandidatController> logger)
    {
        _context = context;
        _environment = environment;
        _logger = logger;
    }

    private int? GetUtilisateurId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);

        return int.TryParse(id, out int utilisateurId) && utilisateurId > 0
            ? utilisateurId : null;
    }

    private async Task<bool> EstCompteActifAsync(int utilisateurId)
    {
        return await _context.Utilisateurs.AnyAsync(u =>
            u.IdUtilisateur == utilisateurId &&
            u.Role == Role.Candidat &&
            u.StatutCompte == StatutCompte.ACTIF);
    }

    private async Task<int?> GetCandidatActifIdAsync()
    {
        var id = GetUtilisateurId();

        if (id == null)
            return null;

        return await EstCompteActifAsync(id.Value) ? id : null;
    }

    private Task<bool> ProfilExisteAsync(int utilisateurId)
    {
        return _context.Candidats.AnyAsync(c =>
            c.UtilisateurId == utilisateurId);
    }

    private static void AppliquerProfil(
        Candidat candidat, CandidatProfilViewModel model)
    {
        candidat.Nom = model.Nom.Trim();
        candidat.Prenom = model.Prenom.Trim();
        candidat.Telephone = (model.Telephone ?? string.Empty).Trim();
        candidat.Ville = (model.Ville ?? string.Empty).Trim();
        candidat.Domaine = (model.Domaine ?? string.Empty).Trim();
        candidat.Presentation = (model.Presentation ?? string.Empty).Trim();
    }

    private string GetDossierCv()
    {
        return Path.Combine(_environment.ContentRootPath, "App_Data", "CVs");
    }

    private string? GetCheminCv(string nomFichier)
    {
        if (string.IsNullOrWhiteSpace(nomFichier) ||
            Path.GetFileName(nomFichier) != nomFichier ||
            Path.GetExtension(nomFichier) != ".pdf" ||
            !Guid.TryParseExact(
                Path.GetFileNameWithoutExtension(nomFichier), "N", out _))
        {
            return null;
        }

        return Path.Combine(GetDossierCv(), nomFichier);
    }

    private void SupprimerCv(string nomFichier)
    {
        var chemin = GetCheminCv(nomFichier);

        if (chemin == null)
            return;

        try
        {
            System.IO.File.Delete(chemin);
        }
        catch (Exception ex) when (
            ex is IOException or UnauthorizedAccessException)
        {
            _logger.LogWarning(ex, "Suppression du CV impossible.");
        }
    }

    [HttpGet]
public async Task<IActionResult> Dashboard()
{
    var id = await GetCandidatActifIdAsync();

    if (id == null)
        return Forbid();

    var candidat = await _context.Candidats
        .AsNoTracking()
        .FirstOrDefaultAsync(c => c.UtilisateurId == id.Value);

    if (candidat == null)
        return View(new CandidatDashboardViewModel());

    var cheminCv = GetCheminCv(candidat.Cv);

    var candidatures = await _context.Candidatures
        .AsNoTracking()
        .Where(c => c.CandidatId == id.Value)
        .OrderByDescending(c => c.DateCandidature)
        .Select(c => new CandidatureDashboardViewModel
        {
            IdCandidature = c.IdCandidature,
            TitreOffre = c.Offre.Titre,
            NomEntreprise = c.Offre.Entreprise.NomEntreprise,
            DateCandidature = c.DateCandidature,
            Statut = c.Statut
        })
        .ToListAsync();

    var model = new CandidatDashboardViewModel
    {
        Nom = candidat.Nom,
        Prenom = candidat.Prenom,
        ProfilExiste = true,
        CvDepose = cheminCv != null &&
            System.IO.File.Exists(cheminCv),
        Candidatures = candidatures
    };

    return View(model);
}

    [HttpGet]
    public async Task<IActionResult> Profil()
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        var candidat = await _context.Candidats
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UtilisateurId == id.Value);

        if (candidat == null)
            return RedirectToAction(nameof(CreateProfil));

        return View(candidat);
    }

    [HttpGet]
    public async Task<IActionResult> CreateProfil()
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        if (await ProfilExisteAsync(id.Value))
            return RedirectToAction(nameof(EditProfil));

        return View(new CandidatProfilViewModel());
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> CreateProfil(
        CandidatProfilViewModel model)
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        if (await ProfilExisteAsync(id.Value))
            return RedirectToAction(nameof(EditProfil));

        if (!ModelState.IsValid)
            return View(model);

        var candidat = new Candidat
        {
            UtilisateurId = id.Value,
            Cv = string.Empty
        };

        AppliquerProfil(candidat, model);
        _context.Candidats.Add(candidat);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            if (await ProfilExisteAsync(id.Value))
                return RedirectToAction(nameof(EditProfil));

            throw;
        }

        TempData["Succes"] = "Votre profil a été créé.";

        return RedirectToAction(nameof(Profil));
    }

    [HttpGet]
    public async Task<IActionResult> EditProfil()
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        var model = await _context.Candidats
            .AsNoTracking()
            .Where(c => c.UtilisateurId == id.Value)
            .Select(c => new CandidatProfilViewModel
            {
                Nom = c.Nom,
                Prenom = c.Prenom,
                Telephone = c.Telephone,
                Ville = c.Ville,
                Domaine = c.Domaine,
                Presentation = c.Presentation
            })
            .FirstOrDefaultAsync();

        if (model == null)
            return RedirectToAction(nameof(CreateProfil));

        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EditProfil(
        CandidatProfilViewModel model)
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        if (!ModelState.IsValid)
            return View(model);

        var candidat = await _context.Candidats.FindAsync(id.Value);

        if (candidat == null)
            return RedirectToAction(nameof(CreateProfil));

        AppliquerProfil(candidat, model);

        await _context.SaveChangesAsync();

        TempData["Succes"] = "Votre profil a été mis à jour.";

        return RedirectToAction(nameof(Profil));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadCv(IFormFile? fichier)
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        var candidat = await _context.Candidats
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UtilisateurId == id.Value);

        if (candidat == null)
            return RedirectToAction(nameof(CreateProfil));

        if (fichier == null || fichier.Length == 0)
            return ErreurCv("Veuillez sélectionner un CV.");

        if (fichier.Length > TailleMaxCv)
            return ErreurCv("Le CV ne doit pas dépasser 5 Mo.");

        if (!string.Equals(Path.GetExtension(fichier.FileName),
            ".pdf", StringComparison.OrdinalIgnoreCase))
        {
            return ErreurCv("Seuls les fichiers PDF sont autorisés.");
        }

        using var memoire = new MemoryStream();

        try
        {
            await fichier.CopyToAsync(memoire);
        }
        catch (IOException ex)
        {
            _logger.LogWarning(ex, "Lecture du CV impossible.");
            return ErreurCv("Impossible de lire le fichier.");
        }

        byte[] contenu = memoire.ToArray();

        if (contenu.LongLength > TailleMaxCv)
            return ErreurCv("Le CV ne doit pas dépasser 5 Mo.");

        string texte = Encoding.ASCII.GetString(contenu);

        if (!texte.StartsWith("%PDF-", StringComparison.Ordinal) ||
            !texte.TrimEnd().EndsWith("%%EOF", StringComparison.Ordinal))
        {
            return ErreurCv("Le fichier PDF est invalide.");
        }

        string ancienCv = candidat.Cv;
        string nouveauCv = Guid.NewGuid().ToString("N") + ".pdf";
        string chemin = Path.Combine(GetDossierCv(), nouveauCv);

        bool fichierCree = false;

        try
        {
            Directory.CreateDirectory(GetDossierCv());

            await using var stream = new FileStream(
                chemin, FileMode.CreateNew, FileAccess.Write);

            fichierCree = true;

            await stream.WriteAsync(contenu);
        }
        catch (Exception ex) when (
            ex is IOException or UnauthorizedAccessException)
        {
            if (fichierCree)
                SupprimerCv(nouveauCv);

            _logger.LogError(ex, "Échec du stockage du CV.");

            return ErreurCv("Impossible d'enregistrer le fichier.");
        }

        int lignesModifiees;

        try
        {
            lignesModifiees = await _context.Candidats
                .Where(c =>
                    c.UtilisateurId == id.Value &&
                    c.Cv == ancienCv &&
                    c.Utilisateur.Role == Role.Candidat &&
                    c.Utilisateur.StatutCompte == StatutCompte.ACTIF)
                .ExecuteUpdateAsync(s =>
                    s.SetProperty(c => c.Cv, nouveauCv));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Échec de la mise à jour du CV.");

            return ErreurCv(
                "L'enregistrement du CV n'a pas pu être confirmé.");
        }

        if (lignesModifiees == 0)
        {
            SupprimerCv(nouveauCv);
            return ErreurCv("Le profil a changé. Veuillez réessayer.");
        }

        if (!string.IsNullOrWhiteSpace(ancienCv))
            SupprimerCv(ancienCv);

        TempData["Succes"] = "Votre CV a été enregistré.";

        return RedirectToAction(nameof(Profil));
    }

    [HttpGet]
    public async Task<IActionResult> DownloadCv()
    {
        var id = await GetCandidatActifIdAsync();

        if (id == null)
            return Forbid();

        var candidat = await _context.Candidats
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UtilisateurId == id.Value);

        if (candidat == null || string.IsNullOrWhiteSpace(candidat.Cv))
            return NotFound();

        var chemin = GetCheminCv(candidat.Cv);

        if (chemin == null)
            return NotFound();

        try
        {
            var stream = new FileStream(
                chemin,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read | FileShare.Delete);

            return File(stream, "application/pdf", "CV.pdf");
        }
        catch (FileNotFoundException)
        {
            return NotFound();
        }
        catch (DirectoryNotFoundException)
        {
            return NotFound();
        }
        catch (Exception ex) when (
            ex is IOException or UnauthorizedAccessException)
        {
            _logger.LogError(ex, "Téléchargement du CV impossible.");
            return StatusCode(500);
        }
    }

    private IActionResult ErreurCv(string message)
    {
        TempData["Erreur"] = message;

        return RedirectToAction(nameof(Profil));
    }
}