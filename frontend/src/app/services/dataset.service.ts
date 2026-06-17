import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API = 'http://localhost:3000/api';

export interface DatasetItem {
  id: number;
  file_name: string;
  original_file_name: string;
  text: string;
  font: string;
  degradations: string;
  status: string;
}

export interface DatasetPage {
  items: DatasetItem[];
  total: number;
  page: number;
  limit: number;
}

@Injectable({ providedIn: 'root' })
export class DatasetService {
  private http = inject(HttpClient);

  getNext(): Observable<DatasetItem> {
    return this.http.get<DatasetItem>(`${API}/dataset/next`);
  }

  getNeighbor(id: number, direction: 'prev' | 'next'): Observable<DatasetItem> {
    return this.http.get<DatasetItem>(`${API}/dataset/neighbor?id=${id}&direction=${direction}`);
  }

  getPage(page: number, limit: number): Observable<DatasetPage> {
    return this.http.get<DatasetPage>(`${API}/dataset?page=${page}&limit=${limit}`);
  }

  update(id: number, data: Partial<DatasetItem>): Observable<DatasetItem> {
    return this.http.post<DatasetItem>(`${API}/dataset/update`, { id, ...data });
  }

  uploadFiles(files: File[]): Observable<{ message: string; count: number }> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return this.http.post<{ message: string; count: number }>(`${API}/upload`, formData);
  }

  getPaths(): Observable<{ outputDir: string; imagesDir: string; datasetPath: string }> {
    return this.http.get<{ outputDir: string; imagesDir: string; datasetPath: string }>(`${API}/paths`);
  }
}
