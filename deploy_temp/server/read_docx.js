const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

const docPath = 'c:/Users/Arslan Malik/Desktop/shehrozMVP/system map.docx';

mammoth.extractRawText({ path: docPath })
    .then(function (result) {
        const text = result.value; // The raw text
        console.log('--- START OF DOC ---');
        console.log(text);
        console.log('--- END OF DOC ---');
    })
    .catch(function (err) {
        console.error(err);
    });
