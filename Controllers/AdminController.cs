using Forsati.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

[Authorize(Roles = Role.Administrateur)]
public class AdminController : Controller
{
    public IActionResult Dashboard() => View();
}
