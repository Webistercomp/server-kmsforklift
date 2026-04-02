import db from '../app/db.js';

export class BrandService {
    static async getAllBrands() {
        const [brands] = await db.query(`SELECT * FROM brands ORDER BY name ASC`);

        return { data: brands, success: true, message: 'Successfully obtained brand data' };
    }

    static async getAllBrandProductCount() {
        const [brands] = await db.query(`
        SELECT b.id, b.name, COUNT(p.brand_id) as total_products FROM brands b LEFT JOIN products p ON b.id = p.brand_id GROUP BY b.id ORDER BY b.name ASC
        `);

        return { data: brands, success: true, message: 'Successfully obtained brand data' };
    }

    static async createNewBrands(name) {
        const [result] = await db.query(`INSERT INTO brands (name) VALUES (?)`, [name.toUpperCase()]);

        return { data: { new_brands: result }, success: true, message: `Successfully create new BRAND: ${name.toUpperCase()}` };
    }

    static async updateBrands(brandId, newName) {
        const [row] = await db.query('SELECT * FROM brands WHERE id = ?', [brandId]);

        if (row.length > 0) {
            const [result] = await db.query('UPDATE brands SET name = ? WHERE id = ?', [newName.toUpperCase(), brandId]);

            return {
                data: { updated_brand: result },
                success: true,
                message: `Successfully updated BRAND: ${newName.toUpperCase()}`,
            };
        }

        return { data: null, success: false, message: `Brand not found!` };
    }

    static async deleteBrands(brandId) {
        const [row] = await db.query('SELECT * FROM brands WHERE id = ?', [brandId]);

        if (row.length > 0) {
            await db.query('DELETE FROM brands WHERE id = ?', [brandId]);

            return { data: { deleted_brand: row[0] }, success: true, message: `Successfully delete BRAND: ${row[0].name}` };
        }

        return { data: null, success: false, message: `Brand not found!` };
    }
}
