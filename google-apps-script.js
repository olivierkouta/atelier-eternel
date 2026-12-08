/**
 * ============================================================================
 * GOOGLE APPS SCRIPT — SUIVI DES LEADS & QUESTIONS ABANDONNÉES (GRATUIT)
 * ============================================================================
 * Mode d'emploi (2 minutes) :
 * 1. Créez un nouveau Google Sheet (ex : "Leads Atelier Éternel").
 * 2. Allez dans Extensions > Apps Script.
 * 3. Collez ce code et cliquez sur Enregistrer.
 * 4. Cliquez sur Déployer > Nouveau déploiement > Application Web.
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 * 5. Copiez l'URL générée et collez-la dans app.js -> CONFIG.WEBHOOK_URL.
 *
 * Résultat : Chaque visiteur a UNE ligne unique (via sessionId) qui se met
 * à jour en direct à chaque étape, et vous voyez immédiatement le statut
 * (started, step_1_completed, abandoned_at_step_2, completed, whatsapp_clicked).
 */

function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = JSON.parse(e.postData.contents);

    // Créer les en-têtes si la feuille est vide
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Session ID",
        "Dernière mise à jour",
        "Statut",
        "Dernière étape",
        "Événement",
        "Date événement",
        "Date carte souhaitée",
        "Nom complet",
        "E-mail",
        "WhatsApp",
        "UTM Source",
        "UTM Campagne",
      ]);
    }

    const rowValues = [
      data.sessionId || "",
      data.timestamp || new Date().toISOString(),
      data.status || "",
      data.lastStepReached || "",
      data.eventType || "",
      data.eventDate || "",
      data.cardDeadline || "",
      data.fullName || "",
      data.email || "",
      data.whatsapp || "",
      data.utmSource || "",
      data.utmCampaign || "",
    ];

    // Mettre à jour la ligne existante si le sessionId est déjà présent
    const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().flat();
    const existingRowIndex = ids.indexOf(data.sessionId);

    if (existingRowIndex > 0) {
      sheet.getRange(existingRowIndex + 1, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
