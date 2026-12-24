// Référence d'une réalisation d'après son rang dans la liste (0 -> GR-R01), affichée dans sa fiche. Dérivée de l'ordre déjà publié :
// aucune donnée nouvelle.
export const projectRef = (index: number): string => `GR-R${String(index + 1).padStart(2, '0')}`;
