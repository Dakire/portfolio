// Mots que les attaquants essaient en premier (français et anglais), écrits à la main : un échantillon, pas une base de fuites.
// L'ordre de COMMON va du plus courant au moins courant : son rang sert d'estimation.

const list = (text: string): string[] => text.trim().split(/\s+/);

/** Mots de passe très courants, et racines de mots de passe. */
export const COMMON = list(`
password motdepasse azerty qwerty admin welcome bienvenue bonjour iloveyou jetaime letmein soleil doudou loulou
dragon monkey football master shadow superman batman princess princesse sunshine secret changeme passe root toor
administrator administrateur user utilisateur test guest invite login default demo temp temporaire access acces
chouchou marseille coucou nicolas camille chocolat baseball pokemon starwars trustno hunter killer michael jordan
freedom whatever computer ordinateur internet samsung google facebook microsoft windows office outlook
azertyuiop qwertyuiop motdepass mdp pass passw0rd p4ssword hello salut merci amour love bisous minecraft fortnite
naruto liverpool arsenal chelsea barcelona juventus psg paris lyon france europe london maison famille
cheval chien chat papillon tigre lion etoile star angel ange charlie ginger cookie pepper cheese summer winter
`);

/** Mots ordinaires souvent choisis : saisons, mois, jours, entreprise, vie courante. */
export const WORDS = list(`
printemps ete automne hiver spring autumn janvier fevrier mars avril mai juin juillet aout septembre octobre novembre
decembre january february march april june july august september october november december lundi mardi mercredi jeudi
vendredi samedi dimanche monday tuesday wednesday thursday friday saturday sunday societe entreprise company bureau
compta comptabilite direction accueil support service serveur server client clients reseau network wifi internet mail
email messagerie contact imprimante printer backup sauvegarde securite security informatique technicien stagiaire
ecole school college lycee universite mairie hopital hospital garage magasin boutique restaurant hotel cafe
musique music guitare guitar piano danse voyage travel vacances holiday plage beach montagne mountain mer ocean
rouge bleu vert jaune noir blanc orange violet rose black white green blue yellow purple silver gold diamond
pomme banane fraise cerise citron apple banana cherry lemon chocolate caramel vanille biscuit fromage baguette
lapin souris oiseau poisson loup renard ours dauphin rabbit mouse bird fish wolf bear tiger horse kitty puppy
voiture moto camion velo avion train bateau ferrari porsche peugeot renault citroen mercedes toyota
papa maman mamie papy frere soeur bebe enfant mother father brother sister baby friend ami copain
magique magic power force victoire victory champion winner legend legende ninja pirate robot matrix phoenix
argent money banque bank million bitcoin crypto lumiere light nuit night lune moon terre earth feu fire eau water
coeur heart bonheur happy sourire smile paix peace liberte liberty espoir hope forever toujours jamais never
rugby tennis basket hockey running fitness equipe team gamer player gaming console playstation nintendo xbox
bretagne normandie alsace corse provence bordeaux toulouse nantes lille nice rennes strasbourg montpellier newyork
`);

/** Prénoms fréquents. */
export const NAMES = list(`
marie jean pierre michel philippe alain patrick thomas julien alexandre antoine maxime kevin romain guillaume florian
clement quentin lucas hugo louis leo gabriel arthur nathan theo enzo mathis adam jules raphael paul martin vincent
olivier laurent stephane christophe sebastien david daniel eric frederic pascal thierry christian bernard francois
nathalie isabelle sylvie catherine valerie sandrine stephanie sophie celine aurelie emilie julie laura marine pauline
manon lea chloe emma ines jade louise alice lina sarah clara anais charlotte mathilde lucie elodie melanie audrey
caroline virginie delphine laetitia james robert john william richard joseph charles matthew anthony mark andrew
joshua jennifer jessica ashley amanda elizabeth emily hannah madison olivia sophia mohamed karim fatima nadia yasmine
`);
