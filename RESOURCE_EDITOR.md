# Resource editor guide

The resource editor is a small local tool. It writes its changes to this project’s files and does not send them to a hosted service.

## Start the editor

1. Install Node.js if it is not already installed.
2. Open a terminal in the repository folder.
3. Run `node tools/resources_editor_server.js`.
4. Open `http://127.0.0.1:4175/ResourceReviewer.html` in your browser. Keep the terminal open while editing.

The reviewer listens on this computer only. Its **Preview the public Resources page** link opens the site at `http://127.0.0.1:4175/resources.html`. The server root (`http://127.0.0.1:4175/`) stays the regular dictionary homepage. Do not expose the port to your network.

## Add or edit a resource

Use the searchable list on the left to select an existing resource, or choose **Add resource** to make a draft. Edit the name, category, description, best-for note, pricing, tags, learning levels and visibility in the form. A card preview updates as you type. Use **Duplicate** to create a separate draft based on a resource. **Delete** asks for confirmation.

The resource ID is stable when you rename a resource. The ID is generated when you add a resource and can be used to keep the featured carousel linked to the same record.

## Edit links and images

Each link has a platform, label and URL. Use **Add a link** to add more; **Open link to test** opens only valid HTTP or HTTPS URLs. Link labels such as “Visit website”, “Watch on YouTube” or “Play game” appear on the public card.

The editor has separate image sections for **Resource image · logo or profile picture** and **Featured image · show the learning experience**. Resource images identify a site, app, organisation or creator on ordinary cards. Featured images appear in the carousel and can show a lesson, game, programme or event. They are independently editable and have separate alt text, source URL and `contain`/`cover` settings. The previews use the same card renderer as the public page.

Use **Find images** to scan the resource website for Open Graph and Twitter card images, Apple touch icons, manifest icons, favicons and page images. Results are selectable but are not automatically applied: check that each one actually represents the resource. **Use website favicon** narrows this to icon candidates. Some sites block automated requests, load images only in JavaScript, or put unrelated material in social preview images, so discovery can miss suitable images or include false positives. The image status filter and **Mark images for manual review** checkbox help track those cases.

Paste a public HTTPS image URL, or choose/drop a PNG, JPEG, WebP or GIF file up to 2 MB. Uploads get unique filenames in `images/resources/`. The editor records the original image URL in the matching source field. External images remain hosted by their source websites and can later change or block hotlinking; local uploads are stored with the project. Add descriptive alternative text when the image conveys information. A missing featured image uses the resource image on a branded background; a missing resource image falls back to the category artwork.

The editor does not capture website screenshots. It has no browser automation dependency, and adding screenshot capture would require a reliable browser runtime beyond the current local Node server. You can upload a screenshot captured separately if you have permission to use it.

## Featured resources, categories and page copy

Open **Featured resources** to choose records for the carousel and move them up or down. Edit each featured card’s short heading and description there. Featured cards reuse the records in the resource list.

Use **Categories** to change names, descriptions, icons and order, or add a category. A category can only be deleted after its resources have been moved elsewhere.

Use **Page content** to edit the title, subtitle, introduction, featured section heading and learner note. The editor shows a text preview of this copy.

## Save and preview

Changes are marked **Unsaved changes** until you choose **Save changes**. The editor warns before you leave with unsaved changes. A successful save updates the master file and the public export:

- `data/resources-master.json` contains all resource records and private editorial notes.
- `data/resources-public.json` contains published records only and omits editorial notes, visibility status and the local image-review flag.
- `data/resources-public.js` is the generated runtime copy used by the static page. It also contains published records only and is safe to load from a `file://` URL.

Draft and hidden resources do not appear on the public page. Do not put confidential information in the master file; if the GitHub repository is public, its committed files can be read by anyone.

The same local server provides the dictionary homepage and Resources page preview. Saving a change in the reviewer refreshes the local public data files, so reload `resources.html` to see the published result. Draft and hidden resources remain out of that preview.

Review the project diff, then commit and push resource changes using your usual Git workflow. The editor does not commit or push anything.
