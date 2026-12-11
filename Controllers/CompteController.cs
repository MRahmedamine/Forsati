using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

public class CompteController : Controller
{
    public IActionResult Connexion() => View();

    public IActionResult Inscription() => View();
}
