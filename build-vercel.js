import { mkdir, copyFile, rm } from 'node:fs/promises';

const requiredFiles = [
    'index.html',
    'load.js',
    'account.js',
    'app.js',
    'exam.js',
    'admin.js',
    'lab.css',
    'exam.css'
];

const optionalFiles = [
    'summit.svg',
    'favicon.ico',
    'three.js',
    'cat.js',
    'waiting.css',
    'waiting.js'
];

await rm('vercel-public', {
    recursive: true,
    force: true
});

await mkdir('vercel-public', {
    recursive: true
});

for (const file of requiredFiles) {
    await copyFile(
        `dist/client/${file}`,
        `vercel-public/${file}`
    );

    console.log(`Copied: ${file}`);
}

for (const file of optionalFiles) {
    try {
        await copyFile(
            `dist/client/${file}`,
            `vercel-public/${file}`
        );

        console.log(`Copied: ${file}`);
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;

        console.log(`Skipped: ${file} (not found)`);
    }
}

console.log('Vercel public assets prepared.');