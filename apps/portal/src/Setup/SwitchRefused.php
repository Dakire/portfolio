<?php

declare(strict_types=1);

namespace Grichard\Portal\Setup;

/** Bascule vers MySQL refusée ou annulée, avec une raison affichable ; l'espace client reste sur SQLite. */
final class SwitchRefused extends \RuntimeException {}
