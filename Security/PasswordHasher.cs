using Forsati.Models;
using Microsoft.AspNetCore.Identity;

namespace Forsati.Security;

public class PasswordHasher
{
    private readonly PasswordHasher<Utilisateur> _hasher = new();

    public string HashPassword(Utilisateur utilisateur, string password)
    {
        return _hasher.HashPassword(utilisateur, password);
    }

    public PasswordVerificationResult VerifyPassword(
        Utilisateur utilisateur, string password)
    {
        return _hasher.VerifyHashedPassword(
            utilisateur,
            utilisateur.MotDePasse,
            password
        );
    }
}