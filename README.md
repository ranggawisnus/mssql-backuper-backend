# MSSQL Extractor - Backup to Excel Converter

Application untuk mengkonversi file backup SQL Server (.bak) menjadi file Excel (.xlsx) yang dikompresi dalam format ZIP.

## Features

- ✅ Upload file backup (.bak) dan konversi otomatis ke Excel
- ✅ Konversi berdasarkan nama file yang sudah ada di folder uploads
- ✅ Streaming conversion dengan real-time progress (Server-Sent Events)
- ✅ Batch processing untuk tabel besar (>1M rows per sheet)
- ✅ Kompresi hasil ke format ZIP
- ✅ Cache hasil konversi (jika file ZIP sudah ada, skip processing)
- ✅ List semua file .bak yang tersedia beserta status ZIP

## Tech Stack

- **Runtime**: Node.js/Bun
- **Framework**: Express.js
- **Database**: SQL Server (mssql)
- **Excel**: ExcelJS
- **Compression**: Archiver (ZIP)
- **File Upload**: Multer

## Project Structure

```
mssql-extractor/
├── src/
│   ├── app.js                    # Main application entry point
│   ├── config.js                 # Configuration (database, paths, settings)
│   ├── controllers/
│   │   ├── convert.controller.js # Conversion logic handlers
│   │   └── list.controller.js    # List files handler
│   ├── services/
│   │   ├── mssql.service.js      # SQL Server backup extraction
│   │   ├── excel.service.js      # Excel conversion service
│   │   └── compress.service.js  # ZIP compression service
│   ├── middlewares/
│   │   └── response.middleware.js # Response helpers & context
│   └── routes/
│       ├── convert.routes.js     # Conversion endpoints
│       └── list.routes.js        # List endpoints
├── uploads/                      # Upload directory untuk .bak files
├── outputs/                      # Output directory untuk .zip files
└── package.json
```

## Installation

```bash
# Install dependencies
bun install
# atau
npm install
```

## Configuration

Buat file `.env` di root directory dengan konfigurasi berikut:

```env
# SQL Server Configuration
MSSQL_USER=your_username
MSSQL_PASS=your_password
MSSQL_HOST=localhost
MSSQL_PORT=1433
MSSQL_DATABASE=master

# SQL Server Backup Directory (path di container/server)
SQL_BACKUP_DIR=/var/opt/mssql/backups

# Application
PORT=4000
```

## Usage

### 1. Start Server

```bash
# Using Bun
bun run src/app.js

# Using Node
node src/app.js
```

Server akan berjalan di `http://localhost:4000` (atau PORT yang dikonfigurasi).

### 2. API Endpoints

#### GET `/list`

Mendapatkan daftar semua file .bak di folder uploads beserta status ZIP-nya.

**Response:**

```json
[
  {
    "bak": "sample_database.bak",
    "isZipExist": true
  },
  {
    "bak": "test_backup.bak",
    "isZipExist": false
  }
]
```

#### POST `/convert/upload`

Upload file .bak dan langsung konversi ke Excel.

**Request:**

- Method: POST
- Content-Type: multipart/form-data
- Body: `bakFile` (file .bak)

**Response:**

- File ZIP yang bisa didownload

#### POST `/convert/by-name`

Konversi file .bak berdasarkan nama file yang sudah ada di folder uploads.

**Request:**

```json
{
  "filename": "sample_database.bak"
}
```

**Response:**

- File ZIP yang bisa didownload

#### POST `/convert/by-name-stream`

Konversi dengan real-time progress menggunakan Server-Sent Events (SSE).

**Request:**

```json
{
  "filename": "sample_database.bak"
}
```

**Response:**
Server-Sent Events stream dengan format:

```
data: {"type":"stage","message":"restore:start"}
data: {"type":"progress","stage":"restore","percent":10}
data: {"type":"stage","message":"restore:done"}
data: {"type":"stage","message":"excel:start"}
data: {"type":"excel","table":"TABLE_NAME","processedTables":5,"totalTables":20}
data: {"type":"progress","stage":"excel","percent":45}
data: {"type":"stage","message":"excel:done"}
data: {"type":"stage","message":"zip:start"}
data: {"type":"progress","stage":"zip","percent":90}
data: {"type":"stage","message":"zip:done"}
data: {"type":"complete","download":"/path/to/file.zip","percent":100}
```

## How It Works

1. **Restore Backup**: File .bak di-restore ke SQL Server temporary database
2. **Extract Tables**: Semua tabel BASE TABLE diekstrak dari database
3. **Convert to Excel**: Setiap tabel dikonversi ke file Excel (.xlsx)
   - Tabel dengan >1M rows akan di-batch menjadi multiple files
   - Format: `TABLE_NAME_part1.xlsx`, `TABLE_NAME_part2.xlsx`, dll.
4. **Compress**: Semua file Excel dikompresi menjadi satu file ZIP
5. **Cleanup**: File ZIP disimpan di folder `outputs/` untuk caching

## File Organization

### Input Files

- **Location**: `uploads/`
- **Format**: `.bak` (SQL Server backup files)

### Output Files

- **Location**: `outputs/{database_name}/`
- **Format**:
  - Individual: `{TABLE_NAME}.xlsx`
  - Batched: `{TABLE_NAME}_part{N}.xlsx`
  - Final: `{database_name}.zip`

### Example

```
outputs/
└── sample_database/
    ├── customers.xlsx
    ├── orders.xlsx
    ├── products.xlsx
    └── ...
└── sample_database.zip  # Final compressed file
```

## Notes

- Pastikan SQL Server container/server dapat mengakses folder backup yang dikonfigurasi
- File ZIP akan di-cache - jika sudah ada, proses konversi akan di-skip
- Untuk tabel yang sangat besar, file Excel akan di-batch (max 1M rows per file)
- Server menggunakan CORS untuk mengizinkan request dari browser

## Troubleshooting

### Error: "Could not determine LogicalName for data file"

- Pastikan file .bak valid dan tidak corrupt
- Check permissions untuk folder backup di SQL Server

### Error: "Conversion failed"

- Check koneksi database
- Verify file .bak ada di folder `uploads/`
- Check disk space untuk output folder

### File ZIP tidak ter-generate

- Check folder `outputs/` permissions
- Verify disk space tersedia

## License

ISC
