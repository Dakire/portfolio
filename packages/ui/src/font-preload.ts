// Police à précharger (<link rel="preload">) : celle du texte et des titres, pour qu'elle soit prête au premier affichage.
// Même fichier que fonts.css (même chemin relatif) : le build n'en produit qu'une copie, le préchargement sert bien la feuille de
// style. IBM Plex Mono ne sert qu'au code et au terminal : elle n'est pas préchargée.
import text from '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2?url';

export const FONT_PRELOAD = { text };
