# CV Builder

Web app that builds a CV in several templates and saves it as JSON, locally or on AWS. No build step, no framework.

## Run
    npm start          # http://localhost:8080   (opening index.html directly does not work: ES modules)
To host it, upload the content of `frontend/` to any static host (e.g. S3 + CloudFront) using HTTPS.
Try it: "Import JSON" -> `data/raghda.json`.

## Layout
    frontend/js/model     data format, dates, migration of old files
    frontend/js/render    one renderer + template list (templates.js)
    frontend/js/ui        editor form
    frontend/js/storage   browser draft, JSON file, cloud
    frontend/js/ats       CV check and job-advert keywords
    frontend/css          cv.css = the CV, app.css = the editor
    backend               Lambda + SAM template
    data                  your CVs (personal data, git-ignored)
    tests

## Add a template
Add an entry in `render/templates.js` and a `.cv-t-<id>` block in `css/cv.css`, then run `npm run test:pdf`.

## Printing
Use "Print / Save PDF" and choose **Save as PDF**, A4, scale 100%, "Headers and footers" off.
The page-number footer needs a recent Chrome or Edge; other browsers may leave it out.

## CV scanners (ATS) and European format
What the one-column templates do: selectable text, one reading order, standard headings, "Apr 2023 – Present"
dates, no icons or text in images. For best results use CEFR language levels and a phone with country code.
`npm run test:pdf` extracts the PDF text and checks the content of `data/raghda.json` comes out in order.
This was not tested against any commercial ATS.

The **Europass portal** only imports Europass XML or PDFs made by Europass. The "European" template is inspired
by it and will not import there.

## AWS
The old app's cloud save/load is **not compatible** until the new backend is deployed: requests now send an access key.

Option A, new stack (needs AWS SAM CLI):

    cd backend && sam build && sam deploy --guided
Then put the `ApiUrl` output in `frontend/js/config.js`.

Option B, keep your current API: upload **both** `index.mjs` and `handler.mjs` to the Lambda, and in API Gateway
add `X-Profile-Key` to the CORS "Access-Control-Allow-Headers", then redeploy the stage.

The first save of a new Profile ID sets its access key. Only a salted hash is stored. A lost key cannot be
recovered; an administrator can delete the item in DynamoDB.

**Old records** have no key and are refused. To migrate: set `ALLOW_LEGACY_CLAIM=true`, load each of your records
with a new key, save it, then set it back to `false`. While it is true, anyone who knows an ID can claim it.

CVs are personal data (GDPR): set `ALLOWED_ORIGIN` to your site, and for real multi-user use replace access
keys with proper logins (e.g. Amazon Cognito) and add a delete function.

## Tests
    npm test                 # data model + backend
    npm run test:pdf         # needs playwright and pdftotext
    node tests/app.e2e.mjs   # needs playwright
