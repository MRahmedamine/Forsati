using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

public class OffresController : Controller
{
    public IActionResult Index() => View();

    public IActionResult Details(int id) => View();
}
