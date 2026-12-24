<?php

declare(strict_types=1);

namespace Grichard\Portal\Audit;

/** Actions gardées dans le journal d'audit. La valeur est enregistrée en base : ne jamais la renommer. */
enum AuditAction: string
{
    case Installed = 'installed';
    case Registered = 'registered';
    case EmailVerified = 'email_verified';
    case Login = 'login';
    case PasswordChanged = 'password_changed';
    case PasswordReset = 'password_reset';
    case InvitationAccepted = 'invitation_accepted';
    case TwoFactorEnabled = 'two_factor_enabled';
    case TwoFactorDisabled = 'two_factor_disabled';
    case BackupCodesRenewed = 'backup_codes_renewed';
    case AccountDeleted = 'account_deleted';
    case AccountLocked = 'account_locked';
    case AccountUnlocked = 'account_unlocked';
    case AccountCreated = 'account_created';
    case AccountDisabled = 'account_disabled';
    case AccountEnabled = 'account_enabled';
    case AdminGranted = 'admin_granted';
    case AdminRevoked = 'admin_revoked';
    case LicenceGranted = 'licence_granted';
    case LicenceRevoked = 'licence_revoked';
    case Migrated = 'migrated';

    public function label(): string
    {
        return match ($this) {
            self::Installed => 'installation, premier administrateur créé',
            self::Registered => 'inscription',
            self::EmailVerified => 'adresse vérifiée',
            self::Login => 'connexion réussie',
            self::PasswordChanged => 'mot de passe modifié',
            self::PasswordReset => 'mot de passe réinitialisé',
            self::InvitationAccepted => 'invitation acceptée',
            self::TwoFactorEnabled => 'double authentification activée',
            self::TwoFactorDisabled => 'double authentification désactivée',
            self::BackupCodesRenewed => 'codes de secours renouvelés',
            self::AccountDeleted => 'compte supprimé',
            self::AccountLocked => 'compte verrouillé (trop d\'essais)',
            self::AccountUnlocked => 'compte déverrouillé',
            self::AccountCreated => 'compte créé',
            self::AccountDisabled => 'compte désactivé',
            self::AccountEnabled => 'compte réactivé',
            self::AdminGranted => 'rôle administrateur donné',
            self::AdminRevoked => 'rôle administrateur retiré',
            self::LicenceGranted => 'licence attribuée',
            self::LicenceRevoked => 'licence révoquée',
            self::Migrated => 'migrations appliquées',
        };
    }
}
