const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

// Create images folder
const imagesDir = path.join(__dirname, 'images');
if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
}

// Get local IP (for local access)
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, imagesDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// HTML Interface
const html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Send Photos</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; justify-content: center; align-items: center; margin: 0; padding: 20px; }
        .container { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 400px; width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
        h1 { color: #333; margin: 0 0 10px 0; font-size: 28px; }
        .icon { font-size: 50px; margin-bottom: 15px; }
        p { color: #666; margin-bottom: 30px; font-size: 16px; }
        .upload-area { border: 3px dashed #667eea; padding: 40px 20px; border-radius: 15px; cursor: pointer; background: #f8f9ff; transition: all 0.3s; }
        .upload-area:hover { background: #e8eaff; border-color: #764ba2; }
        .upload-icon { font-size: 40px; margin-bottom: 10px; }
        .btn { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px 30px; border: none; border-radius: 10px; font-size: 16px; margin-top: 20px; cursor: pointer; width: 100%; transition: transform 0.3s; }
        .btn:hover { transform: scale(1.02); }
        .btn:disabled { background: #ccc; cursor: not-allowed; transform: none; }
        #fileInput { display: none; }
        #selected { margin-top: 15px; color: #333; font-size: 14px; }
        .progress { display: none; margin-top: 20px; }
        .progress-bar { width: 100%; height: 8px; background: #f0f0f0; border-radius: 4px; overflow: hidden; }
        .progress-fill { height: 100%; background: linear-gradient(135deg, #667eea, #764ba2); width: 0%; transition: width 0.3s; }
        .progress-text { margin-top: 10px; font-size: 14px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="icon">📸</div>
        <h1>Send Photos</h1>
        <p>Select photos from your gallery</p>
        <div class="upload-area" onclick="document.getElementById('fileInput').click()">
            <div class="upload-icon">📁</div>
            <div>Tap to select photos</div>
            <div style="font-size: 12px; color: #999; margin-top: 5px;">Max 50 photos</div>
        </div>
        <input type="file" id="fileInput" multiple accept="image/*" onchange="showCount()">
        <div id="selected"></div>
        <button class="btn" id="btn" onclick="upload()" disabled>Send Photos</button>
        <div class="progress" id="progress">
            <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
            <div class="progress-text" id="progressText">Uploading...</div>
        </div>
    </div>
    <script>
        async function showCount() {
            const f = document.getElementById('fileInput').files;
            document.getElementById('selected').textContent = f.length > 0 ? f.length + ' photo(s) selected' : '';
            document.getElementById('btn').disabled = f.length === 0;
        }
        async function upload() {
            const files = document.getElementById('fileInput').files;
            if (files.length === 0) return;
            
            const formData = new FormData();
            for (let f of files) formData.append('photos', f);
            
            document.getElementById('progress').style.display = 'block';
            document.getElementById('btn').disabled = true;
            
            try {
                const res = await fetch('/upload', { method: 'POST', body: formData });
                if (res.ok) { 
                    const text = await res.text();
                    document.querySelector('.container').innerHTML = text; 
                } else { alert('Error uploading'); }
            } catch (e) { alert('Error: ' + e.message); }
            document.getElementById('progress').style.display = 'none';
            document.getElementById('btn').disabled = false;
        }
    </script>
</body>
</html>`;

const successHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Success</title>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; justify-content: center; align-items: center; margin: 0; padding: 20px; }
        .container { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 400px; width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
        h1 { color: #4CAF50; font-size: 28px; margin-bottom: 15px; }
        p { color: #333; font-size: 18px; margin-bottom: 25px; }
        .btn { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px 30px; border: none; border-radius: 10px; font-size: 16px; cursor: pointer; text-decoration: none; }
    </style>
</head>
<body>
    <div class="container">
        <div style="font-size: 50px;">✅</div>
        <h1>Photos Sent!</h1>
        <p>{count} photo(s) received successfully</p>
        <a href="/" class="btn">Send More Photos</a>
    </div>
</body>
</html>`;

// Serve HTML
app.get('/', (req, res) => {
    res.send(html);
});

// Upload endpoint
app.post('/upload', upload.array('photos', 50), (req, res) => {
    if (!req.files || req.files.length === 0) {
        return res.status(400).send('<h1>Error</h1><p>No files uploaded</p>');
    }
    
    console.log(`Received ${req.files.length} photo(s)`);
    
    res.send(successHtml.replace('{count}', req.files.length));
});

// Serve uploaded images
app.use('/images', express.static(imagesDir));

// Gallery endpoint to view uploaded photos
app.get('/gallery', (req, res) => {
    fs.readdir(imagesDir, (err, files) => {
        if (err || !files) {
            return res.send('<h1>No photos yet</h1>');
        }
        
        const imageFiles = files.filter(f => /\.(jpg|jpeg|png|gif|webp)$/i.test(f));
        const imagesHtml = imageFiles.map(file => 
            `<img src="/images/${file}" style="width:150px;height:150px;object-fit:cover;margin:5px;border-radius:10px;">`
        ).join('');
        
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Gallery</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
                    h1 { text-align: center; color: #333; }
                    .gallery { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
                </style>
            </head>
            <body>
                <h1>📸 Uploaded Photos (${imageFiles.length})</h1>
                <div class="gallery">${imagesHtml || '<p>No photos yet</p>'}</div>
                <div style="text-align:center;margin:20px;"><a href="/">Upload More</a></div>
            </body>
            </html>
        `);
    });
});

// Start server
const server = app.listen(PORT, () => {
    const ip = getLocalIP();
    console.log('========================================');
    console.log('📸 Photo Share App Started!');
    console.log('========================================');
    console.log('');
    console.log('🌐 Public access: https://your-app.herokuapp.com');
    console.log('📱 Local access: http://' + ip + ':' + PORT);
    console.log('');
    console.log('📁 Photos saved in: ' + imagesDir);
    console.log('========================================');
});

// Handle Heroku environment
process.on('SIGTERM', () => {
    server.close(() => {
        process.exit(0);
    });
});
