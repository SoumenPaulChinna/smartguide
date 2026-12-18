# Books folder

Save your book PDFs here, with the class number in the file name:

- class-6-english-for-today.pdf
- class-7-english-for-today.pdf

Then, from the server folder:

    npm run import-books -- --dry     (preview the chapters, nothing is saved)
    npm run import-books              (save the chapters to MongoDB)
    npm run import-books -- --by-page (split by PDF pages instead of Unit/Lesson headings)

PDF files are not uploaded to GitHub (see .gitignore in this folder). Each teammate keeps their own copy.
