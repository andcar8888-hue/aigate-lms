import type { Request, Response } from 'express';

export async function uploadImageHandler(req: Request, res: Response) {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  res.status(201).json({ url: `/uploads/images/${req.file.filename}` });
}

export async function uploadPdfHandler(req: Request, res: Response) {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  res.status(201).json({ url: `/uploads/pdfs/${req.file.filename}` });
}
