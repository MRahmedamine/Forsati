using Forsati.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

[Authorize(Roles = nameof(Role.Candidat))]
public class CandidatController : Controller
{
    public IActionResult Dashboard() => View();
}
