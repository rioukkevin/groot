"""
Training data for the intent classifier.

Templates crossed with slot fills, per language. Written by hand rather than
scraped: the label space is a dozen tools and the phrasings are the ways a visitor
actually asks a portfolio a question, which is a small enough world to enumerate
honestly.
"""

EN = {
    "get_availability": [
        "are you free {when}", "are you available {when}", "when are you available",
        "when can you start", "are you taking on work", "do you have availability",
        "are you booked", "when do you have capacity", "can you start {when}",
        "are you looking for work", "are you open to new projects",
        "what is your availability", "are you free for a project",
        "could you start {when}", "any availability {when}", "are you hireable",
        "when are you next free", "do you have time for a project",
    ],
    "get_rates": [
        "what do you charge", "what are your rates", "how much do you cost",
        "what is your day rate", "how much for {work}", "what is your pricing",
        "do you have a day rate", "how much would {work} cost", "price for {work}",
        "what does a day cost", "how do you price work", "what is your fee",
        "are you expensive", "what budget do I need", "cost of {work}",
        "how much per day", "your rate for consulting", "what would you charge for {work}",
    ],
    "get_contact": [
        "how do I contact you", "how can I reach you", "what is your email",
        "how do I get in touch", "where can I find you", "your github",
        "your linkedin", "can I email you", "how to reach out",
        "what is the best way to contact you", "do you have an email",
        "send you a message", "get in touch", "your contact details",
        "how do I hire you", "where do I write to you",
    ],
    "list_roles": [
        "what is your experience", "where have you worked", "your work history",
        "tell me about your career", "what jobs have you had", "your background",
        "how many years of experience", "what companies have you worked for",
        "your professional experience", "have you worked in a team",
        "past employers", "what have you done professionally", "your previous roles",
        "have you ever led a team", "have you managed people", "any management experience",
    ],
    "get_role": [
        "what did you do at {company}", "your role at {company}",
        "what was your job at {company}", "tell me about {company}",
        "how was {company}", "your time at {company}", "why did you leave {company}",
        "what did you build at {company}", "{company}",
    ],
    "get_resume": [
        "your cv", "your resume", "cv", "can I have your cv", "download your cv",
        "do you have a resume", "cv pdf", "send me your resume", "where is your cv",
        "can I get your resume", "resume please", "curriculum vitae",
    ],
    "get_approach": [
        "how do you work", "what is your process", "your method", "your approach",
        "how do you use ai", "how do you work with ai", "what is your workflow",
        "how do you approach a project", "your way of working", "your philosophy",
        "what is the link between humans and ai", "how do you find the real need",
        "do you let ai write your code", "how do you go from a need to an app",
        "walk me through your process", "how do you run a project",
    ],
    "list_projects": [
        "what have you built", "show me your projects", "what projects have you done",
        "what have you made", "side projects",
        "what have you shipped", "things you have built", "your work",
        "list your projects", "what do you build", "any open source",
        "what have you created", "show me your work",
    ],
    "get_skills": [
        "what technologies do you know", "your stack", "what do you know about {tech}",
        "do you know {tech}", "can you do {tech}", "your skills",
        "what languages do you use", "are you good at {tech}",
        "what frameworks do you use", "your tech stack", "do you use {tech}",
        "have you worked with {tech}", "what tools do you use",
        "do you know how to {tech}",
    ],
    "get_education": [
        "where did you study", "your education", "what did you study",
        "your degree", "are you self taught", "what is your background in tech",
        "your diplomas", "which school did you go to", "do you have a degree",
        "your studies", "did you go to university", "your training",
    ],
    "get_profile": [
        "who are you", "tell me about yourself", "introduce yourself",
        "what do you do", "who is kevin", "who is kevin riou", "about you",
        "a bit about you", "your bio", "describe yourself", "what is your job",
        "what are you", "tell me who you are", "your profile", "present yourself",
        "what is your role", "where are you based", "where do you live",
    ],
    "get_project": [
        "tell me about {project}", "what is {project}", "how did you build {project}",
        "details on {project}", "explain {project}", "the {project} project",
        "more about {project}", "what was {project}", "how does {project} work",
        "why did you build {project}",
    ],
}

FR = {
    "get_availability": [
        "êtes-vous disponible", "es-tu dispo", "quand êtes-vous libre",
        "quand pouvez-vous commencer", "avez-vous des disponibilités",
        "êtes-vous libre {when}", "prenez-vous des missions",
        "êtes-vous pris", "quelle est votre disponibilité",
        "pouvez-vous démarrer {when}", "cherchez-vous des missions",
        "avez-vous du temps", "êtes-vous ouvert à un projet",
        "quand seriez-vous libre", "disponibilité",
    ],
    "get_rates": [
        "quels sont vos tarifs", "combien coûtez-vous", "quel est votre tjm",
        "votre tarif journalier", "combien pour {work}", "quel est votre prix",
        "vos prix", "combien ça coûte", "quel budget prévoir",
        "coût de {work}", "combien par jour", "votre tarif pour du conseil",
        "êtes-vous cher", "comment facturez-vous", "prix pour {work}",
    ],
    "get_contact": [
        "comment vous contacter", "comment vous joindre", "quel est votre email",
        "votre adresse mail", "votre github", "votre linkedin",
        "puis-je vous écrire", "comment entrer en contact", "vos coordonnées",
        "où vous écrire", "comment vous embaucher", "je veux vous contacter",
    ],
    "list_roles": [
        "quelle est votre expérience", "où avez-vous travaillé", "votre parcours",
        "votre carrière", "quels postes avez-vous occupés", "votre cv",
        "combien d'années d'expérience", "pour quelles entreprises",
        "vos expériences professionnelles", "avez-vous déjà managé une équipe",
        "vos anciens employeurs", "tu as déjà encadré une équipe",
        "ton expérience", "tes anciens postes",
    ],
    "get_role": [
        "qu'avez-vous fait chez {company}", "votre rôle chez {company}",
        "votre poste chez {company}", "parle-moi de {company}",
        "c'était comment chez {company}", "ton passage chez {company}",
        "pourquoi avoir quitté {company}", "tu faisais quoi chez {company}", "{company}",
    ],
    "get_resume": [
        "votre cv", "ton cv", "cv", "je peux avoir ton cv", "télécharger votre cv",
        "avez-vous un cv", "cv pdf", "envoyez-moi votre cv", "où est ton cv",
        "tu as un cv", "ton cv stp", "curriculum vitae",
    ],
    "get_approach": [
        "comment tu travailles", "quelle est votre méthode", "ta méthode", "votre démarche",
        "comment tu utilises l'ia", "comment travaillez-vous avec l'ia", "ton process",
        "comment abordez-vous un projet", "ta façon de travailler", "ta philosophie",
        "quel lien entre l'humain et l'ia", "comment tu trouves le vrai besoin",
        "tu laisses l'ia écrire ton code", "comment tu passes d'un besoin à une appli",
        "explique ta méthode", "comment se passe un projet avec toi",
    ],
    "list_projects": [
        "qu'avez-vous construit", "montrez-moi vos projets", "vos projets",
        "qu'avez-vous réalisé", "projets personnels",
        "qu'est-ce que vous avez fait", "vos réalisations",
        "listez vos projets", "avez-vous de l'open source", "vos travaux",
    ],
    "get_skills": [
        "quelles technologies connaissez-vous", "votre stack",
        "connaissez-vous {tech}", "savez-vous faire {tech}", "vos compétences",
        "quels langages utilisez-vous", "êtes-vous bon en {tech}",
        "quels frameworks", "utilisez-vous {tech}", "avez-vous fait du {tech}",
        "quels outils utilisez-vous", "que savez-vous faire", "vous connaissez {tech}",
    ],
    "get_education": [
        "où avez-vous étudié", "votre formation", "qu'avez-vous étudié",
        "votre diplôme", "vos études", "tu es autodidacte", "quelle école",
        "tu as un diplôme", "ton parcours scolaire", "tu as fait la fac",
        "ta formation", "tes diplômes",
    ],
    "get_profile": [
        "qui êtes-vous", "parlez-moi de vous", "présentez-vous",
        "que faites-vous", "qui est kevin", "qui est kevin riou",
        "à propos de vous", "votre bio", "décrivez-vous", "quel est votre métier",
        "vous êtes qui", "votre profil", "où êtes-vous basé", "où habitez-vous",
        "quel est votre rôle",
    ],
    "get_project": [
        "parlez-moi de {project}", "qu'est-ce que {project}",
        "comment avez-vous fait {project}", "détails sur {project}",
        "expliquez {project}", "le projet {project}", "plus sur {project}",
        "c'était quoi {project}", "comment fonctionne {project}",
        "pourquoi avoir fait {project}",
    ],
}

SLOTS_EN = {
    "when": ["in september", "next month", "now", "in october", "soon", "this autumn", "in november"],
    "work": ["a web app", "a mobile app", "consulting", "a website", "an audit", "a migration", "architecture work"],
    "company": ["technis", "alpha8", "nareli", "pasquier", "triskalia", "cdg29", "brioche pasquier"],
    "tech": ["react", "next.js", "typescript", "node", "vue", "postgres", "docker",
             "kubernetes", "react native", "graphql", "ai", "llm", "mcp", "tailwind", "python"],
    "project": ["britch", "diagevol", "overlitch", "pandora", "muscintime", "gantt mcp",
                "localhost aliases", "outrans counter", "the vscode extension", "your old portfolios"],
}
SLOTS_FR = {
    "when": ["en septembre", "le mois prochain", "maintenant", "en octobre", "bientôt", "cet automne"],
    "work": ["une application web", "une app mobile", "du conseil", "un site", "un audit", "une migration"],
    "company": ["technis", "alpha8", "nareli", "pasquier", "triskalia", "cdg29", "brioche pasquier"],
    "tech": ["react", "next.js", "typescript", "node", "vue", "postgres", "docker",
             "kubernetes", "react native", "graphql", "l'ia", "les llm", "tailwind", "python"],
    "project": ["britch", "diagevol", "overlitch", "pandora", "muscintime", "gantt mcp",
                "localhost aliases", "outrans counter", "l'extension vscode", "tes anciens portfolios"],
}


# ── the ninth class ────────────────────────────────────────────────────────
# Without it the model must pick one of eight, so "sefsef" lands on whichever
# intent it least dislikes and arrives with enough confidence to look certain.
# A model that can say "I don't know" needs to have been shown what not
# knowing looks like.

OUT_OF_SCOPE_EN = [
    "what is the weather", "what time is it", "who is the president",
    "write me a poem", "what is 2 + 2", "how do I cook pasta",
    "tell me a joke", "what is the capital of france", "translate this",
    "book me a flight", "what is the meaning of life", "play some music",
    "how tall is everest", "who won the world cup", "summarise this article",
    "what is bitcoin worth", "recommend a restaurant", "how do I fix my car",
    "what should I have for dinner", "is it going to rain",
    "who are you talking about", "explain quantum physics", "sing a song",
    "what is the news", "give me directions", "set an alarm",
    "how do I lose weight", "what is your opinion on politics",
    "buy me something", "call my mother", "what happened yesterday",
    "where did macron study", "is the president available", "what does elon musk do",
    "who won the game last night", "best video game", "recommend a board game",
    "weather in paris", "best pizza in naples", "capital of france",
    "best restaurant in paris", "how far is lyon from paris",
    "help", "hello", "hi", "thanks", "ok", "yes", "no", "why", "sure",
    "test", "testing", "asdf", "hmm", "wait", "stop",
]

OUT_OF_SCOPE_FR = [
    "quel temps fait-il", "quelle heure est-il", "qui est le president",
    "ecris moi un poeme", "combien font 2 + 2", "comment cuire des pates",
    "raconte une blague", "quelle est la capitale de la france", "traduis ceci",
    "reserve moi un vol", "quel est le sens de la vie", "mets de la musique",
    "quelle est la hauteur de l everest", "qui a gagne la coupe du monde",
    "resume cet article", "combien vaut le bitcoin", "conseille un restaurant",
    "comment reparer ma voiture", "quoi manger ce soir", "va-t-il pleuvoir",
    "de qui parlez-vous", "explique la physique quantique", "chante une chanson",
    "quelles sont les nouvelles", "donne moi l itineraire", "mets un reveil",
    "comment maigrir", "ton avis sur la politique", "achete moi quelque chose",
    "appelle ma mere", "il s est passe quoi hier",
    "ou a etudie macron", "le president est dispo", "que fait elon musk",
    "qui a gagne le match hier", "meilleur jeu video", "conseille un jeu de societe",
    "quel temps fait-il a paris", "meilleure pizza de naples", "capitale de la france",
    "meilleur restaurant de paris", "lyon c est loin de paris",
    "aide", "bonjour", "salut", "merci", "ok", "oui", "non", "pourquoi",
    "test", "essai", "azerty", "hein", "attends", "stop",
]


def gibberish(seed: int, count: int) -> list:
    """Keyboard mashing and nonsense words.

    Generated rather than hand-written so there is enough of it, and seeded so
    the training set is reproducible. The shapes matter more than the strings:
    repeated syllables ("sefsef"), home-row runs ("asdfgh"), and short
    consonant clusters are what people actually type when testing a box.
    """
    import random

    rng = random.Random(seed)
    rows = []
    cons = "bcdfghjklmnpqrstvwxz"
    vows = "aeiou"
    rows_of = [
        "asdf", "qwerty", "azerty", "sefsef", "hjkl", "zxcv", "wxcv",
        "aaaa", "test123", "qqq", "lorem ipsum", "foo bar", "xyz",
        "abcabc", "dfgdfg", "poiuy", "mlkj", "123456", "aze", "qsd",
    ]
    rows.extend(rows_of)
    for _ in range(count - len(rows_of)):
        n = rng.randint(2, 4)
        syl = "".join(rng.choice(cons) + rng.choice(vows) for _ in range(n))
        if rng.random() < 0.35:
            syl += syl[: rng.randint(2, 4)]  # "sefsef" shape
        if rng.random() < 0.2:
            syl = syl + " " + "".join(rng.choice(cons) for _ in range(rng.randint(2, 5)))
        rows.append(syl)
    return rows



# ── round two: the visitor of the new site ────────────────────────────────
# Kévin is looking for a permanent role, visitors say "tu" as often as
# "vous", and each page gets questions in the other language.

def _extend(table, extra):
    for intent, lines in extra.items():
        have = table.get(intent, [])
        table[intent] = have + [l for l in lines if l not in have]


_extend(EN, {
    "get_profile": ["what do you do for a living", "where are you from", "which city do you live in", "what's your job", "who am I talking to"],
    "get_availability": ["are you open to a permanent role", "are you looking for a full time job", "open to a cdi", "are you job hunting",
                         "can you join a team {when}", "are you free to start", "are you still looking"],
    "get_rates": ["what salary do you expect", "your salary expectations", "how much do you want to earn", "what's your expected pay"],
    "get_contact": ["I want to message you", "can I write to you", "contact form", "let's talk"],
    "list_roles": ["where did you work before", "tell me your career path", "your past jobs", "have you led developers"],
    "get_role": ["your current job", "what is your job today", "your years as a freelancer", "what was ooof.dev"],
    "list_projects": ["your projects", "what did you build", "projects?"],
    "get_project": ["your e-commerce project", "his e-commerce project", "your latest project", "your newest project", "the first project you made"],
    "get_skills": ["what's your stack", "stack?", "tech stack"],
    "get_approach": ["your main strength", "his main strength", "your strong suit", "what's your process", "process?", "your methodology", "how do you go about it", "your way of doing things"],
})
_extend(FR, {
    "get_profile": ["qui es-tu", "tu es qui", "tu fais quoi", "tu fais quoi dans la vie", "tu es basé où", "tu habites où", "c'est quoi ton métier",
                    "parle-moi de toi", "présente-toi"],
    "get_availability": ["tu es dispo", "tu es disponible", "ouvert à un cdi", "tu cherches un cdi", "tu cherches un poste", "tu peux commencer quand",
                         "tu peux démarrer {when}", "tu es libre {when}", "tu es en recherche", "vous cherchez un cdi"],
    "get_rates": ["tes tarifs", "tu coûtes combien", "tes prétentions", "quel salaire tu vises", "ton salaire attendu", "quel salaire"],
    "get_contact": ["comment te contacter", "comment te joindre", "je peux t'écrire", "je veux t'envoyer un message", "ton linkedin", "ton github",
                    "formulaire de contact", "on peut discuter"],
    "list_roles": ["ton parcours", "raconte ton parcours", "tu as bossé où", "tes expériences", "tes anciens jobs", "tu as déjà managé",
                   "tu as encadré des devs", "tes postes précédents"],
    "get_role": ["ton poste actuel", "ton job actuel", "tu fais quoi en ce moment comme poste", "tes années freelance", "ta période freelance",
                 "c'était quoi ooof.dev", "tu faisais quoi chez {company}"],
    "list_projects": ["montre tes projets", "tes projets", "qu'est-ce que tu as construit", "tu as fait quoi comme projets", "projets ?"],
    "get_project": ["ton projet e-commerce", "son projet e-commerce", "ton dernier projet", "ton projet le plus récent", "ton premier projet", "parle-moi de {project}", "c'est quoi {project}"],
    "get_skills": ["ta stack", "c'est quoi ta stack", "tu connais {tech}", "tes technos", "tu codes en quoi", "tu maîtrises {tech}"],
    "get_education": ["tu as étudié où", "ton diplôme", "tu as fait quelles études"],
    "get_resume": ["tu as un cv", "ton cv en pdf", "ton cv en anglais"],
    "get_approach": ["ton point fort", "son point fort", "ta plus grande force", "ton approche", "c'est quoi ta démarche", "ta façon de bosser", "tu bosses comment", "comment tu t'y prends"],
})
# The other language, a little: visitors on /fr type English and back.
_extend(EN, {"get_approach": ["ta méthode", "comment tu travailles"], "get_availability": ["tu es dispo", "es-tu disponible"],
             "get_resume": ["ton cv"], "get_profile": ["qui es-tu"]})
_extend(FR, {"get_approach": ["how do you work", "your method"], "get_availability": ["are you available", "available?"],
             "get_resume": ["your cv"], "get_profile": ["who are you"]})


# ── round three: visitors who talk about Kévin, and the guided tour ───────
# Recruiters ask about him in the third person as often as they ask him.

_extend(EN, {
    "get_profile": ["who is he", "what does he do", "where is he based", "tell me about him", "who is kevin"],
    "get_availability": ["is he available", "is he free", "when can he start", "is he open to a cdi", "is he looking for a job"],
    "get_rates": ["what does he charge", "his salary expectations", "how much does he cost"],
    "get_contact": ["how do I contact him", "how can I reach him", "his linkedin"],
    "list_roles": ["where has he worked", "his experience", "his career", "has he managed a team"],
    "get_role": ["what did he do at {company}", "his role at {company}", "his job at {company}"],
    "list_projects": ["what has he built", "his projects", "show me his work"],
    "get_project": ["tell me about his project {project}", "how did he build {project}", "his latest project"],
    "get_skills": ["what's his stack", "does he know {tech}", "his skills"],
    "get_education": ["where did he study", "his degree", "his education"],
    "get_resume": ["his cv", "can I have his cv", "his resume"],
    "get_approach": ["how does he work", "his method", "his process", "how does he use ai", "his approach"],
    "get_tour": ["give me the tour", "show me around", "where should I start", "guided tour", "show me everything",
                 "take me on a tour", "walk me through the site", "where do I begin", "can you guide me", "tour please"],
})
_extend(FR, {
    "get_profile": ["qui est-il", "il fait quoi", "il est basé où", "parle-moi de lui", "c'est qui kevin"],
    "get_availability": ["il est dispo", "est-il disponible", "il peut commencer quand", "il cherche un cdi", "il est libre"],
    "get_rates": ["il coûte combien", "ses prétentions salariales", "ses tarifs"],
    "get_contact": ["comment le contacter", "comment le joindre", "son linkedin"],
    "list_roles": ["où a-t-il travaillé", "son parcours", "son expérience", "a-t-il déjà managé une équipe"],
    "get_role": ["qu'a-t-il fait chez {company}", "son rôle chez {company}", "son poste chez {company}"],
    "list_projects": ["qu'a-t-il construit", "ses projets", "montre ses réalisations"],
    "get_project": ["parle-moi de son projet {project}", "comment a-t-il fait {project}", "son dernier projet"],
    "get_skills": ["c'est quoi sa stack", "il connaît {tech}", "ses compétences"],
    "get_education": ["où a-t-il étudié", "sa formation", "son diplôme"],
    "get_resume": ["son cv", "je peux avoir son cv", "le cv de kevin"],
    "get_approach": ["comment travaille-t-il", "sa méthode", "sa démarche", "comment il utilise l'ia", "son approche"],
    "get_tour": ["fais-moi visiter", "fais-moi faire le tour", "par où commencer", "visite guidée", "montre-moi tout",
                 "fais-moi la visite", "montre-moi le site", "je commence par où", "tu peux me guider", "visite stp"],
})


# ── round four: the mini-games (tic-tac-toe, connect four, Nim) ───────────

_extend(EN, {
    "play_game": ["can we play", "let's play a game", "I want to play", "challenge me", "can I beat your ai",
                  "play against the ai", "where are the games", "a quick game", "rematch", "let's play tic tac toe",
                  "connect four", "play nim", "the matches game", "noughts and crosses", "can I play against his ai"],
    "get_contact": ["can we talk", "can we have a call"],
})
_extend(FR, {
    "play_game": ["on peut jouer", "on joue", "je veux jouer", "défie-moi", "je peux battre ton ia",
                  "jouer contre l'ia", "où sont les jeux", "une petite partie", "revanche", "on joue au morpion",
                  "puissance 4", "jouer aux allumettes", "le jeu de nim", "une partie de puissance quatre", "je peux jouer contre son ia"],
    "get_contact": ["on peut se parler", "on peut s'appeler"],
})

EN["unknown"] = OUT_OF_SCOPE_EN + gibberish(11, 90)
FR["unknown"] = OUT_OF_SCOPE_FR + gibberish(22, 90)
