using System.Security.Claims;
using Forsati.Data;
using Forsati.Models;
using Forsati.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Forsati.Controllers;

[Authorize(Roles = Role.Candidat)]   // constante, plus nameof(Role.Candidat)
public class CandidatController : Controller
{
    private readonly ForsatiDbContext _context;

    public CandidatController(ForsatiDbContext context)
    {
        _context = context;
    }

    public IActionResult Dashboard() => View();   // remplacé à l'étape Dashboard

    // ---------- Méthodes privées ----------

    private int? GetUtilisateurId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(id, out int utilisateurId) ? utilisateurId : null;
    }

    private async Task<bool> EstCompteActifAsync(int utilisateurId)
    {
        return await _context.Utilisateurs.AnyAsync(u =>
            u.IdUtilisateur == utilisateurId &&
            u.Role == Role.Candidat &&
            u.StatutCompte == StatutCompte.ACTIF);
    }

    // NOUVEAU : regroupe "identité + compte actif" (DRY)
    private async Task<int?> GetCandidatActifIdAsync()
    {
        var utilisateurId = GetUtilisateurId();
        if (utilisateurId == null) return null;

        return await EstCompteActifAsync(utilisateurId.Value) ? utilisateurId : null;
    }

    // NOUVEAU
    private Task<bool> ProfilExisteAsync(int utilisateurId) =>
        _context.Candidats.AnyAsync(c => c.UtilisateurId == utilisateurId);

    // NOUVEAU : copie UNIQUEMENT les champs autorisés (Create et Edit)
    private static void AppliquerProfil(Candidat candidat, CandidatProfilViewModel model)
    {
        candidat.Nom = model.Nom.Trim();
        candidat.Prenom = model.Prenom.Trim();
        candidat.Telephone = (model.Telephone ?? string.Empty).Trim();
        candidat.Ville = (model.Ville ?? string.Empty).Trim();
        candidat.Domaine = (model.Domaine ?? string.Empty).Trim();
        candidat.Presentation = (model.Presentation ?? string.Empty).Trim();
    }

    // ---------- Profil (étape 4, allégé avec le helper) ----------

    [HttpGet]
    public async Task<IActionResult> Profil()
    {
        var utilisateurId = await GetCandidatActifIdAsync();
        if (utilisateurId == null) return Forbid();

        var candidat = await _context.Candidats
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.UtilisateurId == utilisateurId.Value);

        if (candidat == null) return RedirectToAction(nameof(CreateProfil));   // modifié : NotFound -> redirection

        return View(candidat);
    }

    // ---------- NOUVEAU : étape 5, création du profil ----------

    [HttpGet]
    public async Task<IActionResult> CreateProfil()
    {
        var utilisateurId = await GetCandidatActifIdAsync();
        if (utilisateurId == null) return Forbid();

        if (await ProfilExisteAsync(utilisateurId.Value))
            return RedirectToAction(nameof(EditProfil));

        return View(new CandidatProfilViewModel());
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> CreateProfil(CandidatProfilViewModel model)
    {
        var utilisateurId = await GetCandidatActifIdAsync();
        if (utilisateurId == null) return Forbid();

        if (await ProfilExisteAsync(utilisateurId.Value))
            return RedirectToAction(nameof(EditProfil));

        if (!ModelState.IsValid) return View(model);

        var candidat = new Candidat
        {
            UtilisateurId = utilisateurId.Value,   // vient du claim, jamais du formulaire
            Cv = string.Empty                      // le CV se dépose via UploadCv
        };
        AppliquerProfil(candidat, model);
        _context.Candidats.Add(candidat);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Double soumission simultanée : la clé primaire a refusé le 2e INSERT
            if (await ProfilExisteAsync(utilisateurId.Value))
                return RedirectToAction(nameof(EditProfil));
            throw;   // autre cause : on ne masque pas l'erreur
        }

        TempData["Succes"] = "Votre profil a été créé.";
        return RedirectToAction(nameof(Profil));
    }

    // ---------- NOUVEAU : modification du profil ----------

    [HttpGet]
    public async Task<IActionResult> EditProfil()
    {
        var utilisateurId = await GetCandidatActifIdAsync();
        if (utilisateurId == null) return Forbid();

        var model = await _context.Candidats
            .AsNoTracking()
            .Where(c => c.UtilisateurId == utilisateurId.Value)
            .Select(c => new CandidatProfilViewModel
            {
                Prenom = c.Prenom,
                Nom = c.Nom,
                Telephone = c.Telephone,
                Ville = c.Ville,
                Domaine = c.Domaine,
                Presentation = c.Presentation
            })
            .FirstOrDefaultAsync();

        if (model == null) return RedirectToAction(nameof(CreateProfil));

        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EditProfil(CandidatProfilViewModel model)
    {
        var utilisateurId = await GetCandidatActifIdAsync();
        if (utilisateurId == null) return Forbid();

        if (!ModelState.IsValid) return View(model);

        var candidat = await _context.Candidats.FindAsync(utilisateurId.Value);   // clé primaire = UtilisateurId
        if (candidat == null) return RedirectToAction(nameof(CreateProfil));

        AppliquerProfil(candidat, model);
        await _context.SaveChangesAsync();

        TempData["Succes"] = "Votre profil a été mis à jour.";
        return RedirectToAction(nameof(Profil));
    }
}