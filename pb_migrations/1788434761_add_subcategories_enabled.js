/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("subcategories")

  const existing = collection.fields.getByName("enabled")
  if (!existing) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "bool1788434761",
      "name": "enabled",
      "presentable": false,
      "required": false,
      "system": false,
      "type": "bool"
    }))

    app.save(collection)
  }

  const records = app.findAllRecords("subcategories")
  for (const record of records) {
    record.set("enabled", true)
    app.save(record)
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("subcategories")

  collection.fields.removeById("bool1788434761")

  return app.save(collection)
})
