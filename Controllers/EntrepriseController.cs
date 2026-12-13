using Forsati.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

[Authorize(Roles = nameof(Role.Entreprise))]
public class EntrepriseController : Controller
{
    public IActionResult Dashboard() => View();

    public IActionResult Candidatures() => View();
}
