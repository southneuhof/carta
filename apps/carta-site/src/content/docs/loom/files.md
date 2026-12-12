---
title: "File uploads and the file manager"
description: "Choose between stored attachments and local imports, then trace uploads, previews, and file selection."
---
A product photo should appear again after a reload. A CSV import may only need its bytes while the user submits the form. Specify that lifetime before your agent adds the field.

```text
Use $carta-module-design to add one optional photo to Products.
Accept JPEG and PNG files up to 5 MB. Let an editor upload
a photo or choose one they can already access.
Define how replacement, removal, and cancellation affect
a file that another product uses. Stop for review.
```

After approval, ask `$carta-module-development` to implement the change with `$build-resource-form`. Check storage before you try a real upload.

```sh
pnpm module:preflight -- --needs api,web,test,storage
```

## Store a product photo

For a persistent file, use the default asset mode. The resource input for the example photo can use this configuration.

```ts
const photoInput = {
	renderer: 'image',
	props: {
		accept: ['image/jpeg', 'image/png'],
		maxSize: 5,
	},
} as const
```

`maxSize` uses megabytes. Set the corresponding server limits in the approved upload policy. A single field holds an `AssetValue` or `null`. A value has `kind: 'file'`, `id`, `name`, and `url`. Set `multi: true` for a collection. Use `file` for other document types.

In the starter, the agent can trace the upload in `apps/web/src/framework/adapters/storage.ts`.

1. The browser sends the file name, content type, and size to `POST /files/presigned-url`.
2. The browser sends the bytes to the returned upload URL with the specified method and headers.
3. The asset adapter returns the stored value to the input. The [form](/docs/loom/forms/) saves the reference with the product.

An uploaded file can exist before the product is saved. Define a cleanup policy for canceled drafts. Clearing a shared reference and deleting a stored object have different effects.

## Choose an existing file

The starter installs `FrameworkPlugin` and then `FileManagerPlugin` in `apps/web/src/framework/authenticated.ts`. The first supplies the asset adapter for direct uploads and previews. The second supplies the picker.

Check `apps/web/src/framework/adapters/fileManager.ts` for the root and supported operations. The starter lists entries under `uploads/`. The value adapter converts a selected file to the stored model. A folder cannot become a field value. If a provider omits an operation such as folder creation, the picker hides that action.

## Import a local file

For a one-time import, use `renderer: 'file'` with `props: { mode: 'file' }`. The draft holds a browser `File`. Read the bytes inside `submit` and send the payload the API accepts. The local input needs no asset adapter. Check file size and the parsed import rules separately.

## Check the result

Upload a photo and reopen the product. Confirm that its preview still loads. Choose the same photo on a second product, then remove the first reference. Compare both records with the approved policy. If the upload fails, check the API response and the storage request separately. Keep signed URLs out of reports.
