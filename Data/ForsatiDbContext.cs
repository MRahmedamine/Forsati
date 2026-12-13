using Forsati.Models;
using Microsoft.EntityFrameworkCore;

namespace Forsati.Data;

public class ForsatiDbContext : DbContext
{
    public ForsatiDbContext(DbContextOptions<ForsatiDbContext> options) : base(options) { }

    public DbSet<Utilisateur> Utilisateurs => Set<Utilisateur>();
    public DbSet<Entreprise> Entreprises => Set<Entreprise>();
    public DbSet<Candidat> Candidats => Set<Candidat>();
    public DbSet<Offre> Offres => Set<Offre>();
    public DbSet<Candidature> Candidatures => Set<Candidature>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Utilisateur>(e =>
        {
            e.HasKey(u => u.IdUtilisateur);
            e.Property(u => u.Email).HasMaxLength(256).IsRequired();
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.MotDePasse).HasMaxLength(512).IsRequired();
            e.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
            e.Property(u => u.StatutCompte).HasConversion<string>().HasMaxLength(20);

            e.HasOne(u => u.Entreprise)
             .WithOne(en => en.Utilisateur)
             .HasForeignKey<Entreprise>(en => en.UtilisateurId);

            e.HasOne(u => u.Candidat)
             .WithOne(c => c.Utilisateur)
             .HasForeignKey<Candidat>(c => c.UtilisateurId);
        });

        modelBuilder.Entity<Entreprise>(e =>
        {
            e.HasKey(en => en.UtilisateurId);
            e.Property(en => en.NomEntreprise).HasMaxLength(200).IsRequired();
            e.Property(en => en.Domaine).HasMaxLength(100);
            e.Property(en => en.Ville).HasMaxLength(100);
            e.Property(en => en.Telephone).HasMaxLength(30);
            e.Property(en => en.Presentation).HasMaxLength(2000);
        });

        modelBuilder.Entity<Candidat>(c =>
        {
            c.HasKey(ca => ca.UtilisateurId);
            c.Property(ca => ca.Nom).HasMaxLength(100).IsRequired();
            c.Property(ca => ca.Prenom).HasMaxLength(100).IsRequired();
            c.Property(ca => ca.Telephone).HasMaxLength(30);
            c.Property(ca => ca.Ville).HasMaxLength(100);
            c.Property(ca => ca.Domaine).HasMaxLength(100);
            c.Property(ca => ca.Presentation).HasMaxLength(2000);
            c.Property(ca => ca.Cv).HasMaxLength(4000);
        });

        modelBuilder.Entity<Offre>(o =>
        {
            o.HasKey(of => of.IdOffre);
            o.Property(of => of.Titre).HasMaxLength(200).IsRequired();
            o.Property(of => of.Description).HasMaxLength(4000);
            o.Property(of => of.Missions).HasMaxLength(4000);
            o.Property(of => of.ProfilRecherche).HasMaxLength(4000);
            o.Property(of => of.Domaine).HasMaxLength(100);
            o.Property(of => of.Ville).HasMaxLength(100);
            o.Property(of => of.TypeContrat).HasConversion<string>().HasMaxLength(20);
            o.Property(of => of.Statut).HasConversion<string>().HasMaxLength(20);

            o.HasOne(of => of.Entreprise)
             .WithMany(en => en.Offres)
             .HasForeignKey(of => of.EntrepriseId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Candidature>(ca =>
        {
            ca.HasKey(c => c.IdCandidature);
            ca.Property(c => c.Cv).HasMaxLength(4000);
            ca.Property(c => c.Statut).HasConversion<string>().HasMaxLength(20);

            ca.HasOne(c => c.Candidat)
              .WithMany(cd => cd.Candidatures)
              .HasForeignKey(c => c.CandidatId)
              .OnDelete(DeleteBehavior.Restrict);

            ca.HasOne(c => c.Offre)
              .WithMany(o => o.Candidatures)
              .HasForeignKey(c => c.OffreId)
              .OnDelete(DeleteBehavior.Cascade);

            ca.HasOne(c => c.Entreprise)
              .WithMany(en => en.Candidatures)
              .HasForeignKey(c => c.EntrepriseId)
              .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
