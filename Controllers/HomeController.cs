using Microsoft.AspNetCore.Mvc;

namespace Forsati.Controllers;

public class HomeController : Controller
{
    public IActionResult Index() => View();

    public IActionResult Error() => View();
}
