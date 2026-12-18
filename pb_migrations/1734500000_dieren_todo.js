/// <reference path="../pb_data/types.d.ts" />

// Maakt de tabel voor taken, lijsten en voortgang.
// Iedereen kan alleen de eigen gegevens lezen en wijzigen.
migrate((app) => {
  // Alleen de beheerder maakt accounts aan (geen open registratie).
  const users = app.findCollectionByNameOrId("users");
  users.createRule = null;
  app.save(users);

  const items = new Collection({
    type: "base",
    name: "items",
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    createRule: "@request.auth.id != '' && user = @request.auth.id",
    updateRule: "user = @request.auth.id && (@request.body.user:isset = false || @request.body.user = @request.auth.id)",
    deleteRule: "user = @request.auth.id",
    fields: [
      { name: "user", type: "relation", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { name: "kind", type: "text", required: true, max: 20 },
      { name: "key", type: "text", required: true, max: 60 },
      { name: "data", type: "json", maxSize: 200000 },
      { name: "created", type: "autodate", onCreate: true },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_items_user_kind_key ON items (user, kind, `key`)"],
  });
  app.save(items);

  // Beperk het aantal inlogpogingen en verzoeken.
  const s = app.settings();
  s.meta.appName = "Dieren To Do";
  s.rateLimits.enabled = true;
  // Elke nacht om 3:00 een back-up op de server; de laatste 14 blijven bewaard.
  s.backups.cron = "0 3 * * *";
  s.backups.cronMaxKeep = 14;
  app.save(s);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("items"));
});
