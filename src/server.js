import express, { json, urlencoded } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { AuthService } from './service/auth-service.js';
import { authMiddleware } from './middleware/auth-middleware.js';
import { ProductService } from './service/product-service.js';
import { BrandService } from './service/brand-service.js';
import { TypeService } from './service/type-service.js';
import { SpecService } from './service/spec-service.js';
import multer, { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import db from './app/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env.local';

dotenv.config({ path: path.resolve(envFile) });

const app = express();
const PORT = process.env.PORT || 3000;

const uplaodDir = path.resolve(__dirname, '../public/files');
if (!existsSync(uplaodDir)) {
    mkdirSync(uplaodDir, { recursive: true });
}

const storage = diskStorage({
    destination: function (req, file, cb) {
        cb(null, uplaodDir);
    },
    filename: function (req, file, cb) {
        const originalName = file.originalname.replace(/\s+/g, '_');
        const uniqueName = Date.now() + '_' + originalName;
        cb(null, uniqueName);
    },
});

const upload = multer({ storage });

app.use(express.static(path.join(__dirname, '../public/dist')));
app.use(json());
app.use(urlencoded({ extended: true }));

app.get('/api/hello', (req, res) => {
    res.json({ message: 'Hello from KMS Forklift' });
});

// PUBLIC ROUTES
app.get('/api/public/products', async (req, res) => {
    const { filterName, filterBrand, filterType, apiKey, page } = req.query;

    const result = await ProductService.getAllProductPub({ filterName, filterBrand, filterType, page });

    return res.json(result);
});

app.get('/api/public/brands', async (req, res) => {
    const result = await BrandService.getAllBrands();

    return res.json(result);
});

app.get('/api/public/types', async (req, res) => {
    const result = await TypeService.getAllTypes();

    return res.json(result);
});

// AUTH ROUTES
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;

    if (!email) return res.json({ success: false, message: 'Email tidak boleh kossong!' });
    if (!password) return res.json({ success: false, message: 'Password tidak boleh kossong!' });

    const { data, success, message } = await AuthService.register({ email, password });

    if (!success) return res.json({ data: null, success, message });

    return res.json({ data, success, message });
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email) return res.json({ success: false, message: 'Email tidak boleh kossong!' });
    if (!password) return res.json({ success: false, message: 'Password tidak boleh kossong!' });

    const { data, success, message } = await AuthService.login({ email, password });

    if (!success) {
        return res.json({ data: null, success, message });
    }

    return res.json({ data, success, message });
});

app.get('/api/who-is', authMiddleware, async (req, res) => {
    const { data, success, message } = await AuthService.whoisme(req);

    return res.json({ data, success, message });
});

// PRODUCTS ROUTE
app.get('/api/products', authMiddleware, async (req, res) => {
    const result = await ProductService.getAllProducts();

    return res.json(result);
});

app.post('/api/products', authMiddleware, async (req, res) => {
    const { product } = req.body;

    const result = await ProductService.createNewProduct(product);

    res.json(result);
});

app.patch('/api/products', authMiddleware, async (req, res) => {
    const { productId, product, details } = req.body;

    const result = await ProductService.updateProductWithDetails(productId, product, details);

    return res.json(result);
});

app.delete('/api/products', authMiddleware, async (req, res) => {
    const { productId } = req.body;

    const result = await ProductService.deleteProduct(productId);

    return res.json(result);
});

// BRANDS ROUTE
app.get('/api/brands', authMiddleware, async (req, res) => {
    const withTotal = req.query.withTotal;

    if (withTotal) {
        const result = await BrandService.getAllBrandProductCount();

        return res.json(result);
    }
    const result = await BrandService.getAllBrands();

    return res.json(result);
});

app.post('/api/brands', authMiddleware, async (req, res) => {
    const { name } = req.body;

    if (!name) return res.json({ data: null, success: false, message: 'Nama brand tidak boleh kosong' });

    const result = await BrandService.createNewBrands(name);

    return res.json(result);
});

app.patch('/api/brands', authMiddleware, async (req, res) => {
    const { newName, brandId } = req.body;

    if (!newName) return res.json({ data: null, success: false, message: 'Nama edit brand tidak boleh kosong' });
    if (!brandId) return res.json({ data: null, success: false, message: 'Id brand tidak boleh kosong' });

    const result = await BrandService.updateBrands(brandId, newName);

    return res.json(result);
});

app.delete('/api/brands', authMiddleware, async (req, res) => {
    const { brandId } = req.body;

    if (!brandId) return res.json({ data: null, success: false, message: 'Id brand tidak boleh kosong' });

    const result = await BrandService.deleteBrands(brandId);

    return res.json(result);
});

// TYPE ROUTES
app.get('/api/types', authMiddleware, async (req, res) => {
    const withTotal = req.query.withTotal;

    if (withTotal) {
        const result = await TypeService.getAllTypesProductCount();

        return res.json(result);
    }
    const result = await TypeService.getAllTypes();

    return res.json(result);
});

app.post('/api/types', authMiddleware, async (req, res) => {
    const { name } = req.body;

    if (!name) return res.json({ data: null, success: false, message: 'Nama type tidak boleh kosong' });

    const result = await TypeService.createNewType(name);

    return res.json(result);
});

app.patch('/api/types', authMiddleware, async (req, res) => {
    const { typeId, newName } = req.body;

    if (!newName) return res.json({ data: null, success: false, message: 'Nama edit type tidak boleh kosong' });
    if (!typeId) return res.json({ data: null, success: false, message: 'Id type tidak boleh kosong' });

    const result = await TypeService.updateType({ typeId, newName });

    return res.json(result);
});

app.delete('/api/types', authMiddleware, async (req, res) => {
    const { typeId } = req.body;

    if (!typeId) return res.json({ data: null, success: false, message: 'Id type tidak boleh kosong' });

    const result = await TypeService.deleteType(typeId);

    return res.json(result);
});

// SPECS ROUTES
app.get('/api/specs', authMiddleware, async (req, res) => {
    const result = await SpecService.getAllSpec();

    return res.json(result);
});

app.post('/api/specs', authMiddleware, async (req, res) => {
    const newSpecData = req.body;

    const result = await SpecService.createNewSpec(newSpecData);

    return res.json(result);
});

app.patch('/api/specs', authMiddleware, async (req, res) => {
    const newSpecData = req.body;

    if (newSpecData.id === null || newSpecData.id === undefined)
        return res.json({ data: null, success: false, message: 'Update data spec gagal: id tidak boleh kosong' });

    const result = await SpecService.updateSpec(newSpecData);

    return res.json(result);
});

app.delete('/api/specs', authMiddleware, async (req, res) => {
    const { id } = req.body;

    if (id === null || id === undefined) return res.json({ data: null, success: false, message: 'Delete data spec gagal: id tidak boleh kosong' });

    const result = await SpecService.deleteSpec(id);

    return res.json(result);
});

// UPLOAD ROUTE
app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'File upload kosong' });
    }

    const imgPath = `/assets/${req.file.filename}`;

    res.json({
        success: true,
        data: {
            filename: req.file.filename,
            path: imgPath,
            user: req.user,
        },
        message: 'Berhasil upload gambar',
    });
});

app.delete('/assets/:filename', async (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '..', 'public', 'files', filename);

    try {
        await fs.access(filePath);

        await fs.unlink(filePath);
        return res.json({ data: filename, success: true, message: 'Berhasil hapus file' });
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.status(404).json({ message: 'File tidak ditemukan' });
        } else {
            console.error(error);
            res.status(500).json({ message: 'Gagal hapus file' });
        }
    }
});

app.use('/assets', express.static(path.join(__dirname, '../public/files/')));

app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/dist', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
