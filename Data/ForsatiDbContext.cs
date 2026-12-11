using Microsoft.EntityFrameworkCore;

namespace Forsati.Data;

public class ForsatiDbContext : DbContext
{
    public ForsatiDbContext(DbContextOptions<ForsatiDbContext> options) : base(options)
    {
    }

    // Les DbSet<T> seront ajoutés au fil des entités (Utilisateur, Offre, Candidature, Cv...).
}
