import path from 'path';
import db from '../app/db.js';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class ProductService {
    static async getAllProductPub({ filterName = '', filterBrand = '', filterType = '', page, itemPerPage = 10 }) {
        const [[{ total_products }]] = await db.query('SELECT COUNT(*) as total_products FROM products');

        let sql = `SELECT p.id, p.name, p.img, p.brand_id, p.type_id, p.short_desc, p.long_desc, p.created_at, b.name as brand_name, t.name as type_name
            FROM products p
            LEFT JOIN brands b ON p.brand_id = b.id 
            LEFT JOIN types t ON p.type_id = t.id 
            WHERE 1=1`;

        const params = [];

        if (filterName) {
            sql += ` AND p.name LIKE ?`;
            params.push(`%${filterName}%`);
        }
        if (filterBrand) {
            sql += ' AND p.brand_id = ?';
            params.push(filterBrand);
        }
        if (filterType) {
            sql += ' AND p.type_id = ?';
            params.push(filterType);
        }

        sql += ' ORDER BY p.brand_id ASC, p.type_id ASC, p.id ASC';

        if (page) {
            const offset = (page - 1) * itemPerPage;
            sql += ' LIMIT ? OFFSET ?';
            params.push(itemPerPage, offset);
        }

        const [products] = await db.query(sql, params);
        if (products.length === 0) {
            return { data: [], recordsTotal: total_products, recordsFiltered: products.length, success: true, message: 'Product not found' };
        }

        const productIds = products.map((p) => p.id);
        const [details] = await db.query(
            'SELECT pd.*, pd.spesification_value AS spec_value, s.name AS spec_name, s.unit AS spec_unit FROM product_details pd JOIN spesifications s ON pd.spesification_id = s.id WHERE product_id IN (?)',
            [productIds]
        );

        const productMap = new Map();
        products.forEach((p) => productMap.set(p.id, { ...p, details: [] }));
        details.forEach((d) => {
            productMap.get(d.product_id).details.push(d);
        });

        const result = Array.from(productMap.values());

        return { data: result, recordsTotal: total_products, recordsFiltered: products.length, success: true, message: 'Successfully obtained product data' };
    }

    static async getAllProducts() {
        const [result] = await db.query(
            `SELECT p.id, p.name, p.img, p.brand_id, p.type_id, p.short_desc, p.long_desc, p.created_at, b.name as brand_name, t.name as type_name, pd.id as detail_id, pd.spesification_id as spec_id, pd.spesification_value as spec_value, sp.name as spec_name, sp.tag_name as spec_tag_name, sp.unit as spec_unit 
            FROM products p 
            LEFT JOIN product_details pd ON p.id = pd.product_id
            LEFT JOIN spesifications sp ON pd.spesification_id = sp.id
            LEFT JOIN brands b ON p.brand_id = b.id 
            LEFT JOIN types t ON p.type_id = t.id 
            ORDER BY p.brand_id ASC, p.type_id ASC, p.id ASC, pd.spesification_id ASC`
        );

        const products = [];
        let lastId = null;

        result.forEach((row) => {
            if (lastId !== row.id) {
                products.push({
                    id: row.id,
                    name: row.name,
                    img: row.img,
                    brand_id: row.brand_id,
                    type_id: row.type_id,
                    short_desc: row.short_desc,
                    long_desc: row.long_desc,
                    created_at: row.created_at,
                    brand_name: row.brand_name,
                    type_name: row.type_name,
                    details: [],
                });
                lastId = row.id;
            }

            if (row.detail_id) {
                products[products.length - 1].details.push({
                    id: row.detail_id,
                    spec_id: row.spec_id,
                    spec_value: row.spec_value,
                    spec_name: row.spec_name,
                    spec_tag_name: row.spec_tag_name,
                    spec_unit: row.spec_unit,
                });
            }
        });

        return { data: products, success: true, message: 'Successfully obtained product data' };
    }

    static async createNewProduct(newProduct) {
        const conn = await db.getConnection();

        try {
            const { details, ...products } = newProduct;

            await conn.beginTransaction();

            const [result] = await conn.execute('INSERT INTO products (name, img, brand_id, type_id, short_desc, long_desc) VALUES (?, ?, ?, ?, ?, ?)', [
                products.name,
                products.img === '' ? null : products.img,
                products.brand,
                products.type,
                products.desc,
                products.long_desc,
            ]);

            const productId = result.insertId;

            const detailValues = details.map((d) => [productId, d.spec_id, d.spec_value]);
            await conn.query(`INSERT INTO product_details (product_id, spesification_id, spesification_value) VALUES ?`, [detailValues]);

            await conn.commit();

            return { data: products, success: true, message: 'Successfully create new product' };
        } catch (error) {
            await conn.rollback();
            console.error('Insert gagal: ', error);
            return { data: null, success: false, message: 'Failed to add new product' };
        } finally {
            conn.release();
        }
    }

    static async updateProductWithDetails(productId, product, productDetail) {
        const detailsFieldMap = {
            spec_id: 'spesification_id',
            spec_value: 'spesification_value',
        };

        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            if (product && Object.keys(product).length > 0) {
                const fields = Object.keys(product);
                const values = Object.values(product);

                const setClause = fields.map((f) => `${f} = ?`).join(', ');
                await conn.execute(`UPDATE products SET ${setClause} WHERE id = ?`, [...values, productId]);
            }

            if (Array.isArray(productDetail)) {
                const [oldDetails] = await conn.query('SELECT id FROM product_details WHERE product_id = ?', [productId]);

                const oldIds = oldDetails.map((d) => d.id);
                const newIds = productDetail.filter((d) => d.id).map((d) => d.id);

                for (const d of productDetail) {
                    if (d.id && oldIds.includes(d.id)) {
                        // UPDATE IF ID EXIST
                        delete d.spec_tag_name;
                        delete d.spec_unit;

                        const fields = Object.keys(d).filter((k) => k !== 'id' && detailsFieldMap[k]);
                        const values = fields.map((k) => d[k]);
                        const setClause = fields.map((f) => `${detailsFieldMap[f]} = ?`).join(', ');

                        await conn.execute(`UPDATE product_details SET ${setClause} WHERE id = ?`, [...values, d.id]);
                    } else {
                        // INSERT WHEN ID NOT EXIST
                        await conn.execute('INSERT INTO product_details (product_id, spesification_id, spesification_value) VALUES (?, ?, ?)', [
                            productId,
                            d.spec_id,
                            d.spec_value,
                        ]);
                    }
                }

                const idsToDelete = oldIds.filter((id) => !newIds.includes(id));
                if (idsToDelete.length > 0) {
                    await conn.query('DELETE FROM product_details WHERE id IN (?)', [idsToDelete]);
                }
            }

            await conn.commit();
            return { data: productId, success: true, message: 'Successfully updated product' };
        } catch (error) {
            await conn.rollback();
            console.error(error);
            return { data: null, success: false, message: 'failed to update product data' };
        } finally {
            conn.release();
        }
    }

    static async deleteProduct(productId) {
        const conn = await db.getConnection();

        try {
            await conn.beginTransaction();

            const [row] = await db.query('SELECT * FROM products WHERE id = ?', [productId]);

            if (row.length === 0) {
                await conn.rollback();
                return { data: null, success: false, message: 'Failed to delete product, product not found' };
            }

            const imgFile = row[0].img.replace('assets/', '');

            await conn.execute('DELETE FROM product_details WHERE product_id = ?', [productId]);

            const [result] = await conn.execute('DELETE FROM products WHERE id = ?', [productId]);

            if (imgFile) {
                const imgPath = path.join(__dirname, '..', '..', 'public', 'files', imgFile);

                try {
                    await fs.unlink(imgPath);
                } catch (error) {
                    console.warn('Image file might not exist:', error);
                }
            }

            await conn.commit();
            return { data: productId, success: true, message: 'Successfully deleted product' };
        } catch (error) {
            await conn.rollback();
            console.error(error);
            return { data: null, success: false, message: 'Failed to delete product' };
        } finally {
            conn.release();
        }
    }
}
