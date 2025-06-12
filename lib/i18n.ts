"use client"

import { useState, useEffect } from "react"

export type Language = "fr" | "en"

export interface Translations {
  // Navigation
  back: string
  home: string
  logout: string

  // Authentication
  login: string
  email: string
  "email-placeholder": string
  "login-button": string
  "login-register": string
  "first-visit-note": string
  connecting: string

  // Room management
  "baby-tracker": string
  "track-baby-activities": string
  "my-baby-rooms": string
  "click-to-access": string
  "create-baby-room": string
  "create-room-description": string
  creating: string
  "create-room": string
  "join-baby-room": string
  "join-room-description": string
  "room-code-placeholder": string
  joining: string
  join: string

  // Room details
  "room-name": string
  "room-name-description": string
  "modify-room-name": string
  "modify-room-name-description": string
  "room-name-placeholder": string
  confirm: string
  cancel: string
  owner: string
  editor: string
  viewer: string
  "copy-code": string
  copied: string
  "read-only-mode": string
  "read-only-description": string

  // Baby management
  "baby-management": string
  "select-baby": string
  "add-baby": string
  "baby-name": string
  "baby-name-placeholder": string
  add: string
  "no-babies": string
  "add-baby-to-start": string
  "owner-no-babies": string

  // Baby information
  "modify-baby-info": string
  "birth-date": string
  "gestation-weeks": string
  "gestation-placeholder": string
  age: string
  day: string
  days: string
  month: string
  months: string
  year: string
  years: string
  and: string
  premature: string
  "full-term": string
  "post-term": string
  "born-before-37": string
  "born-37-42": string
  "born-after-42": string
  "save-changes": string
  "delete-baby": string
  "delete-baby-warning": string
  "delete-baby-confirm": string
  "logs-will-be-deleted": string
  log: string
  logs: string
  "delete-permanently": string

  // Logs
  "add-log": string
  "add-log-for": string
  "date-time": string
  "milk-quantity": string
  "milk-type": string
  "breast-milk": string
  "formula-milk": string
  "important-note": string
  "note-placeholder": string
  "weight-grams": string
  "weight-placeholder": string
  pee: string
  poop: string
  "log-history": string
  "no-logs": string
  date: string
  time: string
  type: string
  weight: string
  note: string
  actions: string
  "modify-log": string
  "modify-log-from": string

  // Health indicator
  "health-indicator": string
  "not-enough-data": string
  "add-logs-for-analysis": string
  "normal-development": string
  "indicators-positive": string
  "monitor-lightly": string
  "some-points-monitor": string
  "needs-attention": string
  "points-need-attention": string
  "significant-weight-loss": string
  "positive-weight-gain": string
  "low-milk-premature": string
  "possibly-insufficient-milk": string
  "good-feeding": string
  "possibly-low-pee": string
  "possibly-low-poop": string
  "concerning-remarks": string

  // Dialogs and alerts
  "delete-room": string
  "delete-room-confirm": string
  "delete-room-warning": string
  deleting: string
  delete: string

  // Messages and errors
  "room-not-found": string
  "unauthorized-access": string
  loading: string
  "room-created-success": string
  "room-joined-success": string
  "room-deleted-success": string
  "baby-added-success": string
  "log-added-success": string
  "error-creating-room": string
  "error-joining-room": string
  "error-loading": string
  "no-permission-add-baby": string
  "no-permission-add-log": string
  "no-permission-modify-log": string
  "no-permission-modify-baby": string
  "no-permission-delete-baby": string

  // Debug
  debug: string
  "diagnostic-rls": string
  "diagnostic-room": string
  "reload-rooms": string

  // Theme
  "change-theme": string
  light: string
  dark: string
  system: string
}

const translations: Record<Language, Translations> = {
  fr: {
    // Navigation
    back: "Retour",
    home: "Accueil",
    logout: "Déconnexion",

    // Authentication
    login: "Connexion",
    email: "Email",
    "email-placeholder": "votre@email.com",
    "login-button": "Se connecter / S'inscrire",
    "login-register": "Se connecter / S'inscrire",
    "first-visit-note": "Si c'est votre première visite, un compte sera créé automatiquement",
    connecting: "Connexion...",

    // Room management
    "baby-tracker": "Baby Tracker",
    "track-baby-activities": "Suivez les activités de votre bébé en famille",
    "my-baby-rooms": "Mes Baby Rooms",
    "click-to-access": "Cliquez pour accéder à vos rooms",
    "create-baby-room": "Créer une Baby Room",
    "create-room-description": "Créez une nouvelle room avec un nom personnalisé",
    creating: "Création...",
    "create-room": "Créer une room",
    "join-baby-room": "Rejoindre une Baby Room",
    "join-room-description": "Entrez le code de la room pour la rejoindre",
    "room-code-placeholder": "Ex: ROOM-ABC123",
    joining: "Connexion...",
    join: "Rejoindre",

    // Room details
    "room-name": "Nom de la room",
    "room-name-description": "Donnez un nom à votre room pour l'identifier plus facilement",
    "modify-room-name": "Modifier le nom de la room",
    "modify-room-name-description": "Modifiez le nom de votre room pour l'identifier plus facilement",
    "room-name-placeholder": "Ex: Chambre de bébé, Suivi Emma...",
    confirm: "Confirmer",
    cancel: "Annuler",
    owner: "Propriétaire",
    editor: "Éditeur",
    viewer: "Lecteur",
    "copy-code": "Copier",
    copied: "Copié!",
    "read-only-mode": "Mode lecture seule",
    "read-only-description": "Vous pouvez consulter les logs mais pas en ajouter de nouveaux",

    // Baby management
    "baby-management": "Gestion des bébés",
    "select-baby": "Sélectionner un bébé :",
    "add-baby": "Ajouter un bébé :",
    "baby-name": "Nom du bébé",
    "baby-name-placeholder": "Nom du bébé",
    add: "Ajouter",
    "no-babies": "Aucun bébé ajouté pour le moment",
    "add-baby-to-start": "Ajoutez un bébé pour commencer à enregistrer ses activités",
    "owner-no-babies": "Le propriétaire de cette room n'a pas encore ajouté de bébé",

    // Baby information
    "modify-baby-info": "Modifier les informations de",
    "birth-date": "Date de naissance",
    "gestation-weeks": "Semaines de gestation",
    "gestation-placeholder": "Ex: 32.5",
    age: "Âge",
    day: "jour",
    days: "jours",
    month: "mois",
    months: "mois",
    year: "an",
    years: "ans",
    and: "et",
    premature: "Prématuré",
    "full-term": "À terme",
    "post-term": "Post-terme",
    "born-before-37": "Né avant 37 semaines",
    "born-37-42": "Né entre 37 et 42 semaines",
    "born-after-42": "Né après 42 semaines",
    "save-changes": "Sauvegarder les modifications",
    "delete-baby": "Supprimer ce bébé",
    "delete-baby-warning": "Cette action supprimera définitivement le bébé et tous ses logs",
    "delete-baby-confirm": "Supprimer",
    "logs-will-be-deleted": "sera supprimé",
    log: "log",
    logs: "logs",
    "delete-permanently": "Supprimer définitivement",

    // Logs
    "add-log": "Ajouter le log",
    "add-log-for": "Ajouter un log pour",
    "date-time": "Date et heure",
    "milk-quantity": "Quantité de lait (ml)",
    "milk-type": "Type de lait",
    "breast-milk": "Lait maternel",
    "formula-milk": "Lait en formule",
    "important-note": "Remarque importante (optionnel)",
    "note-placeholder": "Ex: Bébé agité, a bien dormi après...",
    "weight-grams": "Poids (grammes)",
    "weight-placeholder": "Ex: 3250",
    pee: "Pipi",
    poop: "Caca",
    "log-history": "Historique des logs",
    "no-logs": "Aucun log enregistré pour ce bébé",
    date: "Date",
    time: "Heure",
    type: "Type",
    weight: "Poids",
    note: "Remarque",
    actions: "Actions",
    "modify-log": "Modifier le log du",
    "modify-log-from": "Modifier le log du",

    // Health indicator
    "health-indicator": "Indicateur de santé",
    "not-enough-data": "Pas assez de données",
    "add-logs-for-analysis": "Ajoutez des logs pour obtenir une analyse de santé",
    "normal-development": "Développement normal",
    "indicators-positive": "Les indicateurs semblent positifs",
    "monitor-lightly": "Surveillance légère",
    "some-points-monitor": "Quelques points à surveiller",
    "needs-attention": "À surveiller",
    "points-need-attention": "nécessite une attention",
    "significant-weight-loss": "Perte de poids significative détectée",
    "positive-weight-gain": "Prise de poids positive",
    "low-milk-premature": "Quantité de lait faible pour un bébé prématuré",
    "possibly-insufficient-milk": "Quantité de lait possiblement insuffisante",
    "good-feeding": "Bonne prise alimentaire",
    "possibly-low-pee": "Fréquence des urines possiblement faible",
    "possibly-low-poop": "Fréquence des selles possiblement faible",
    "concerning-remarks": "Plusieurs remarques préoccupantes récentes",

    // Dialogs and alerts
    "delete-room": "Supprimer la room",
    "delete-room-confirm": "Êtes-vous sûr de vouloir supprimer la room",
    "delete-room-warning": "? Cette action est irréversible et supprimera tous les bébés et logs associés.",
    deleting: "Suppression...",
    delete: "Supprimer",

    // Messages and errors
    "room-not-found": "Room non trouvée",
    "unauthorized-access": "Accès non autorisé à cette room",
    loading: "Chargement...",
    "room-created-success": "Room créée avec succès",
    "room-joined-success": "Room rejointe avec succès",
    "room-deleted-success": "Room supprimée avec succès",
    "baby-added-success": "Bébé ajouté avec succès",
    "log-added-success": "Log ajouté avec succès",
    "error-creating-room": "Erreur lors de la création de la room",
    "error-joining-room": "Erreur lors de la connexion à la room",
    "error-loading": "Erreur lors du chargement",
    "no-permission-add-baby": "Vous n'avez pas les permissions pour ajouter un bébé",
    "no-permission-add-log": "Vous n'avez pas les permissions pour ajouter un log",
    "no-permission-modify-log": "Vous n'avez pas les permissions pour modifier un log",
    "no-permission-modify-baby": "Vous n'avez pas les permissions pour modifier un bébé",
    "no-permission-delete-baby": "Vous n'avez pas les permissions pour supprimer un bébé",

    // Debug
    debug: "Debug",
    "diagnostic-rls": "Diagnostic RLS",
    "diagnostic-room": "Diagnostic Room",
    "reload-rooms": "Recharger les rooms",

    // Theme
    "change-theme": "Changer de thème",
    light: "Clair",
    dark: "Sombre",
    system: "Système",
  },

  en: {
    // Navigation
    back: "Back",
    home: "Home",
    logout: "Logout",

    // Authentication
    login: "Login",
    email: "Email",
    "email-placeholder": "your@email.com",
    "login-button": "Login / Sign up",
    "login-register": "Login / Sign up",
    "first-visit-note": "If this is your first visit, an account will be created automatically",
    connecting: "Connecting...",

    // Room management
    "baby-tracker": "Baby Tracker",
    "track-baby-activities": "Track your baby's activities with family",
    "my-baby-rooms": "My Baby Rooms",
    "click-to-access": "Click to access your rooms",
    "create-baby-room": "Create a Baby Room",
    "create-room-description": "Create a new room with a custom name",
    creating: "Creating...",
    "create-room": "Create room",
    "join-baby-room": "Join a Baby Room",
    "join-room-description": "Enter the room code to join it",
    "room-code-placeholder": "Ex: ROOM-ABC123",
    joining: "Joining...",
    join: "Join",

    // Room details
    "room-name": "Room name",
    "room-name-description": "Give your room a name to identify it more easily",
    "modify-room-name": "Modify room name",
    "modify-room-name-description": "Modify your room name to identify it more easily",
    "room-name-placeholder": "Ex: Baby's room, Emma tracking...",
    confirm: "Confirm",
    cancel: "Cancel",
    owner: "Owner",
    editor: "Editor",
    viewer: "Viewer",
    "copy-code": "Copy",
    copied: "Copied!",
    "read-only-mode": "Read-only mode",
    "read-only-description": "You can view logs but cannot add new ones",

    // Baby management
    "baby-management": "Baby management",
    "select-baby": "Select a baby:",
    "add-baby": "Add a baby:",
    "baby-name": "Baby name",
    "baby-name-placeholder": "Baby name",
    add: "Add",
    "no-babies": "No babies added yet",
    "add-baby-to-start": "Add a baby to start recording activities",
    "owner-no-babies": "The owner of this room hasn't added any babies yet",

    // Baby information
    "modify-baby-info": "Modify information for",
    "birth-date": "Birth date",
    "gestation-weeks": "Gestation weeks",
    "gestation-placeholder": "Ex: 32.5",
    age: "Age",
    day: "day",
    days: "days",
    month: "month",
    months: "months",
    year: "year",
    years: "years",
    and: "and",
    premature: "Premature",
    "full-term": "Full-term",
    "post-term": "Post-term",
    "born-before-37": "Born before 37 weeks",
    "born-37-42": "Born between 37 and 42 weeks",
    "born-after-42": "Born after 42 weeks",
    "save-changes": "Save changes",
    "delete-baby": "Delete this baby",
    "delete-baby-warning": "This action will permanently delete the baby and all logs",
    "delete-baby-confirm": "Delete",
    "logs-will-be-deleted": "will be deleted",
    log: "log",
    logs: "logs",
    "delete-permanently": "Delete permanently",

    // Logs
    "add-log": "Add log",
    "add-log-for": "Add log for",
    "date-time": "Date and time",
    "milk-quantity": "Milk quantity (ml)",
    "milk-type": "Milk type",
    "breast-milk": "Breast milk",
    "formula-milk": "Formula milk",
    "important-note": "Important note (optional)",
    "note-placeholder": "Ex: Baby restless, slept well after...",
    "weight-grams": "Weight (grams)",
    "weight-placeholder": "Ex: 3250",
    pee: "Pee",
    poop: "Poop",
    "log-history": "Log history",
    "no-logs": "No logs recorded for this baby",
    date: "Date",
    time: "Time",
    type: "Type",
    weight: "Weight",
    note: "Note",
    actions: "Actions",
    "modify-log": "Modify log from",
    "modify-log-from": "Modify log from",

    // Health indicator
    "health-indicator": "Health indicator",
    "not-enough-data": "Not enough data",
    "add-logs-for-analysis": "Add logs to get health analysis",
    "normal-development": "Normal development",
    "indicators-positive": "Indicators seem positive",
    "monitor-lightly": "Light monitoring",
    "some-points-monitor": "Some points to monitor",
    "needs-attention": "Needs attention",
    "points-need-attention": "need attention",
    "significant-weight-loss": "Significant weight loss detected",
    "positive-weight-gain": "Positive weight gain",
    "low-milk-premature": "Low milk quantity for premature baby",
    "possibly-insufficient-milk": "Possibly insufficient milk quantity",
    "good-feeding": "Good feeding intake",
    "possibly-low-pee": "Possibly low urination frequency",
    "possibly-low-poop": "Possibly low bowel movement frequency",
    "concerning-remarks": "Several concerning recent remarks",

    // Dialogs and alerts
    "delete-room": "Delete room",
    "delete-room-confirm": "Are you sure you want to delete room",
    "delete-room-warning": "? This action is irreversible and will delete all associated babies and logs.",
    deleting: "Deleting...",
    delete: "Delete",

    // Messages and errors
    "room-not-found": "Room not found",
    "unauthorized-access": "Unauthorized access to this room",
    loading: "Loading...",
    "room-created-success": "Room created successfully",
    "room-joined-success": "Room joined successfully",
    "room-deleted-success": "Room deleted successfully",
    "baby-added-success": "Baby added successfully",
    "log-added-success": "Log added successfully",
    "error-creating-room": "Error creating room",
    "error-joining-room": "Error joining room",
    "error-loading": "Error loading",
    "no-permission-add-baby": "You don't have permission to add a baby",
    "no-permission-add-log": "You don't have permission to add a log",
    "no-permission-modify-log": "You don't have permission to modify a log",
    "no-permission-modify-baby": "You don't have permission to modify a baby",
    "no-permission-delete-baby": "You don't have permission to delete a baby",

    // Debug
    debug: "Debug",
    "diagnostic-rls": "RLS Diagnostic",
    "diagnostic-room": "Room Diagnostic",
    "reload-rooms": "Reload rooms",

    // Theme
    "change-theme": "Change theme",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
}

// Hook pour utiliser les traductions
export function useTranslations() {
  const [language, setLanguage] = useState<Language>("fr")
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    // Récupérer la langue depuis le localStorage
    const savedLanguage = localStorage.getItem("baby-tracker-language") as Language
    if (savedLanguage && (savedLanguage === "fr" || savedLanguage === "en")) {
      setLanguage(savedLanguage)
    } else {
      // Détecter la langue du navigateur
      const browserLanguage = navigator.language.toLowerCase()
      if (browserLanguage.startsWith("en")) {
        setLanguage("en")
      } else {
        setLanguage("fr")
      }
    }
  }, [])

  const changeLanguage = (newLanguage: Language) => {
    setLanguage(newLanguage)
    if (mounted) {
      localStorage.setItem("baby-tracker-language", newLanguage)
    }
  }

  const t = (key: keyof Translations): string => {
    return translations[language][key] || key
  }

  return {
    language,
    changeLanguage,
    t,
    mounted,
  }
}

// Hook pour obtenir seulement la fonction de traduction
export function useT() {
  const { t } = useTranslations()
  return t
}
