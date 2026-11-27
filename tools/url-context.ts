/**
 * URL Context Tool - Enhanced Web Content Analysis
 * Inspired by Gemini's URL Context capabilities for real-time web content processing
 * 
 * Features:
 * - Multi-format support (HTML, PDF, JSON, XML, CSV, images)
 * - Content synthesis across multiple URLs
 * - Structured metadata extraction
 * - Citation and grounding support
 * - Real-time content fetching with fallback caching
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
// @ts-ignore - pdf-extract doesn't have TypeScript definitions
// PDFExtract will be dynamically imported when needed
import sharp from 'sharp';
import { URL } from 'url';

export interface UrlContextResult {
  success: boolean;
  data?: {
    content: string;
    metadata: {
      url: string;
      title?: string;
      contentType: string;
      wordCount: number;
      extractedAt: string;
      structure?: {
        headings: string[];
        links: string[];
        images: string[];
      };
      sourceCount?: number;
      pageCount?: number;
      imageInfo?: {
        width?: number;
        height?: number;
        format?: string;
        size?: number;
      };
    };
    citations?: {
      segments: Array<{
        text: string;
        startIndex: number;
        endIndex: number;
        sourceUrl: string;
      }>;
    };
  }[];
  error?: string;
  insights?: string[];
  processingTime?: number;
}

export interface UrlContextOptions {
  maxContentLength?: number;
  includeImages?: boolean;
  extractStructure?: boolean;
  enableCitations?: boolean;
  timeout?: number;
}

class UrlContextProcessor {
  private cache = new Map<string, any>();
  private readonly defaultOptions: UrlContextOptions = {
    maxContentLength: 50000,
    includeImages: true,
    extractStructure: true,
    enableCitations: true,
    timeout: 30000
  };

  async processUrls(urls: string[], options: UrlContextOptions = {}): Promise<UrlContextResult> {
    const startTime = Date.now();
    const opts = { ...this.defaultOptions, ...options };
    const results: any[] = [];
    const insights: string[] = [];

    try {
      for (const url of urls) {
        try {
          const result = await this.processSingleUrl(url, opts);
          if (result) {
            results.push(result);
            insights.push(`Successfully processed ${url} (${result.metadata.contentType})`);
          }
        } catch (error) {
          insights.push(`Failed to process ${url}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      if (results.length === 0) {
        return {
          success: false,
          error: 'No URLs could be processed successfully',
          insights,
          processingTime: Date.now() - startTime
        };
      }

      return {
        success: true,
        data: results,
        insights,
        processingTime: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        insights,
        processingTime: Date.now() - startTime
      };
    }
  }

  private async processSingleUrl(url: string, options: UrlContextOptions) {
    // Check cache first
    const cacheKey = `${url}-${JSON.stringify(options)}`;
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < 3600000) { // 1 hour cache
        return cached.data;
      }
    }

    const response = await axios.get(url, {
      timeout: options.timeout,
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Cognitive-Architect-URLContext/1.0'
      }
    });

    const contentTypeHeader = response.headers['content-type'];
    const contentType = Array.isArray(contentTypeHeader)
      ? contentTypeHeader.join(';')
      : String(contentTypeHeader || '');
    const buffer = Buffer.from(response.data);
    
    let result;
    
    if (contentType.includes('text/html')) {
      result = await this.processHtml(buffer.toString(), url, options);
    } else if (contentType.includes('application/pdf')) {
      result = await this.processPdf(buffer, url, options);
    } else if (contentType.includes('application/json')) {
      result = await this.processJson(buffer.toString(), url, options);
    } else if (contentType.includes('text/')) {
      result = await this.processText(buffer.toString(), url, options);
    } else if (contentType.includes('image/')) {
      result = await this.processImage(buffer, url, options);
    } else {
      throw new Error(`Unsupported content type: ${contentType}`);
    }

    // Cache the result
    this.cache.set(cacheKey, {
      data: result,
      timestamp: Date.now()
    });

    return result;
  }

  private async processHtml(html: string, url: string, options: UrlContextOptions) {
    const $ = cheerio.load(html);
    
    // Extract title
    const title = $('title').text().trim() || $('h1').first().text().trim();
    
    // Remove script and style elements
    $('script, style, nav, footer, aside').remove();
    
    // Extract main content
    let content = $('main, article, .content, #content').text() || $('body').text();
    content = content.replace(/\s+/g, ' ').trim();
    
    // Content length limit removed - return full content

    const metadata: any = {
      url,
      title,
      contentType: 'text/html',
      wordCount: content.split(/\s+/).length,
      extractedAt: new Date().toISOString()
    };

    if (options.extractStructure) {
      metadata.structure = {
        headings: $('h1, h2, h3, h4, h5, h6').map((_, el) => $(el).text().trim()).get(),
        links: $('a[href]').map((_, el) => $(el).attr('href')).get().slice(0, 20),
        images: $('img[src]').map((_, el) => $(el).attr('src')).get().slice(0, 10)
      };
    }

    return {
      content,
      metadata
    };
  }

  private async processPdf(buffer: Buffer, url: string, options: UrlContextOptions) {
    try {
      // Dynamic import for PDF processing
      const { getDocument } = await import('pdfjs-dist');
      
      const pdf = await getDocument({ data: buffer }).promise;
      const numPages = pdf.numPages;
      let fullText = '';
      const pageTexts: string[] = [];
      
      // Extract text from all pages
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .filter((item: any) => item.str)
          .map((item: any) => item.str)
          .join(' ');
        pageTexts.push(pageText);
        fullText += pageText + '\n';
      }
      
      // Apply content length limit if specified
      if (options.maxContentLength && fullText.length > options.maxContentLength) {
        fullText = fullText.substring(0, options.maxContentLength) + '...';
      }
      
      return {
        content: fullText.trim(),
        metadata: {
          url,
          title: `PDF Document (${numPages} pages)`,
          contentType: 'application/pdf',
          wordCount: fullText.split(/\s+/).length,
          extractedAt: new Date().toISOString(),
          pageCount: numPages,
          structure: options.extractStructure ? {
            pages: pageTexts.map((text, index) => ({
              pageNumber: index + 1,
              wordCount: text.split(/\s+/).length,
              preview: text.substring(0, 200) + '...'
            }))
          } : undefined
        }
      };
    } catch (error) {
      // Fallback to basic metadata if PDF processing fails
      return {
        content: `PDF processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        metadata: {
          url,
          title: 'PDF Document (Processing Failed)',
          contentType: 'application/pdf',
          wordCount: 0,
          extractedAt: new Date().toISOString(),
          pageCount: 0
        }
      };
    }
  }

  private async processJson(jsonStr: string, url: string, options: UrlContextOptions) {
    try {
      const data = JSON.parse(jsonStr);
      
      // Enhanced JSON analysis
      const analysis = this.analyzeJsonStructure(data);
      let content = '';
      
      if (options.extractStructure) {
        // Provide structured summary
        content = `JSON Structure Analysis:\n`;
        content += `- Type: ${analysis.type}\n`;
        content += `- Total Keys: ${analysis.totalKeys}\n`;
        content += `- Depth: ${analysis.maxDepth}\n`;
        content += `- Array Items: ${analysis.arrayItems}\n`;
        
        if (analysis.schema) {
          content += `\nSchema Overview:\n${JSON.stringify(analysis.schema, null, 2)}\n`;
        }
        
        if (analysis.sampleData) {
          content += `\nSample Data:\n${JSON.stringify(analysis.sampleData, null, 2)}`;
        }
      } else {
        // Full JSON content
        const jsonString = JSON.stringify(data, null, 2);
        content = options.maxContentLength && jsonString.length > options.maxContentLength
          ? jsonString.substring(0, options.maxContentLength) + '...'
          : jsonString;
      }
      
      return {
        content,
        metadata: {
          url,
          title: `JSON Data (${analysis.type})`,
          contentType: 'application/json',
          wordCount: content.split(/\s+/).length,
          extractedAt: new Date().toISOString(),
          jsonInfo: {
            ...analysis,
            size: JSON.stringify(data).length
          }
        }
      };
    } catch (error) {
      throw new Error(`JSON processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  private analyzeJsonStructure(data: any, depth = 0): any {
    const analysis = {
      type: Array.isArray(data) ? 'array' : typeof data,
      totalKeys: 0,
      maxDepth: depth,
      arrayItems: 0,
      schema: {} as any,
      sampleData: null as any
    };
    
    if (Array.isArray(data)) {
      analysis.arrayItems = data.length;
      if (data.length > 0) {
        // Analyze first few items for schema
        const sampleSize = Math.min(3, data.length);
        analysis.sampleData = data.slice(0, sampleSize);
        
        // Generate schema from first item
        if (typeof data[0] === 'object' && data[0] !== null) {
          analysis.schema = this.generateSchema(data[0]);
        }
      }
    } else if (typeof data === 'object' && data !== null) {
      const keys = Object.keys(data);
      analysis.totalKeys = keys.length;
      analysis.schema = this.generateSchema(data);
      
      // Create sample with limited keys
      const sampleKeys = keys.slice(0, 5);
      analysis.sampleData = {};
      sampleKeys.forEach(key => {
        analysis.sampleData[key] = data[key];
      });
      
      // Calculate max depth
      for (const key of keys) {
        if (typeof data[key] === 'object' && data[key] !== null) {
          const subAnalysis = this.analyzeJsonStructure(data[key], depth + 1);
          analysis.maxDepth = Math.max(analysis.maxDepth, subAnalysis.maxDepth);
        }
      }
    }
    
    return analysis;
  }
  
  private generateSchema(obj: any): any {
    if (Array.isArray(obj)) {
      return {
        type: 'array',
        items: obj.length > 0 ? this.generateSchema(obj[0]) : 'unknown'
      };
    }
    
    if (typeof obj === 'object' && obj !== null) {
      const schema: any = { type: 'object', properties: {} };
      for (const [key, value] of Object.entries(obj)) {
        schema.properties[key] = this.generateSchema(value);
      }
      return schema;
    }
    
    return { type: typeof obj };
  }

  private async processText(text: string, url: string, options: UrlContextOptions) {
    try {
      // Enhanced text analysis
      const analysis = this.analyzeTextContent(text);
      
      // Apply content length limit if specified
      let content = text;
      if (options.maxContentLength && text.length > options.maxContentLength) {
        content = text.substring(0, options.maxContentLength) + '...';
      }
      
      // Detect structured formats within text
      let detectedFormat = 'plain';
      let structuredData = null;
      
      // Check for CSV format
      if (this.isCSVFormat(text)) {
        detectedFormat = 'csv';
        structuredData = this.parseCSV(text);
      }
      // Check for XML format
      else if (this.isXMLFormat(text)) {
        detectedFormat = 'xml';
        structuredData = await this.parseXML(text);
      }
      // Check for YAML format
      else if (this.isYAMLFormat(text)) {
        detectedFormat = 'yaml';
        try {
          const yaml = await import('js-yaml');
          structuredData = yaml.load(text);
        } catch (yamlError) {
          // YAML parsing failed, treat as plain text
        }
      }
      
      return {
        content,
        metadata: {
          url,
          title: `Text Document (${detectedFormat.toUpperCase()})`,
          contentType: detectedFormat === 'plain' ? 'text/plain' : `text/${detectedFormat}`,
          wordCount: content.split(/\s+/).length,
          extractedAt: new Date().toISOString(),
          textAnalysis: {
            ...analysis,
            detectedFormat,
            structuredData: structuredData ? {
              type: detectedFormat,
              preview: JSON.stringify(structuredData).substring(0, 200) + '...'
            } : undefined
          }
        }
      };
    } catch (error) {
      throw new Error(`Text processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  private analyzeTextContent(text: string) {
    const lines = text.split('\n');
    const words = text.split(/\s+/);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    return {
      lineCount: lines.length,
      wordCount: words.length,
      sentenceCount: sentences.length,
      characterCount: text.length,
      averageWordsPerSentence: sentences.length > 0 ? Math.round(words.length / sentences.length) : 0,
      averageCharactersPerWord: words.length > 0 ? Math.round(text.length / words.length) : 0
    };
  }
  
  private isCSVFormat(text: string): boolean {
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    if (lines.length < 2) return false;
    
    const firstLineCommas = (lines[0].match(/,/g) || []).length;
    if (firstLineCommas === 0) return false;
    
    // Check if most lines have similar comma count
    let consistentLines = 0;
    for (let i = 1; i < Math.min(5, lines.length); i++) {
      const commas = (lines[i].match(/,/g) || []).length;
      if (Math.abs(commas - firstLineCommas) <= 1) {
        consistentLines++;
      }
    }
    
    return consistentLines >= Math.min(3, lines.length - 1);
  }
  
  private parseCSV(text: string) {
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    if (lines.length === 0) return null;
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1, Math.min(6, lines.length)).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      return row;
    });
    
    return {
      headers,
      rowCount: lines.length - 1,
      sampleRows: rows
    };
  }
  
  private isXMLFormat(text: string): boolean {
    const trimmed = text.trim();
    return trimmed.startsWith('<') && trimmed.includes('</') && trimmed.endsWith('>');
  }
  
  private async parseXML(text: string) {
    try {
      const { parseStringPromise } = await import('xml2js');
      const result = await parseStringPromise(text);
      return {
        rootElement: Object.keys(result)[0],
        structure: this.simplifyXMLStructure(result)
      };
    } catch (error) {
      return null;
    }
  }
  
  private simplifyXMLStructure(obj: any, depth = 0): any {
    if (depth > 3) return '[...deep structure...]';
    
    if (Array.isArray(obj)) {
      return obj.length > 3 ? `[Array of ${obj.length} items]` : obj.map(item => this.simplifyXMLStructure(item, depth + 1));
    }
    
    if (typeof obj === 'object' && obj !== null) {
      const simplified: any = {};
      const keys = Object.keys(obj).slice(0, 5);
      keys.forEach(key => {
        simplified[key] = this.simplifyXMLStructure(obj[key], depth + 1);
      });
      return simplified;
    }
    
    return obj;
  }
  
  private isYAMLFormat(text: string): boolean {
    const lines = text.split('\n');
    let yamlIndicators = 0;
    
    for (const line of lines.slice(0, 10)) {
      const trimmed = line.trim();
      if (trimmed.includes(': ') || trimmed.startsWith('- ') || trimmed.startsWith('---')) {
        yamlIndicators++;
      }
    }
    
    return yamlIndicators >= 2;
  }

  private async processImage(buffer: Buffer, url: string, options: UrlContextOptions) {
    if (!options.includeImages) {
      throw new Error('Image processing disabled');
    }

    try {
      const metadata = await sharp(buffer).metadata();
      
      // Enhanced image analysis
      let analysisResult = '';
      let ocrText = '';
      
      // Basic image analysis
      const stats = await sharp(buffer).stats();
      const dominantChannel = stats.channels.reduce((prev, current) => 
        (prev.mean > current.mean) ? prev : current
      );
      
      analysisResult = `Image Analysis: ${metadata.width}x${metadata.height} ${metadata.format?.toUpperCase()}, ` +
        `${Math.round(buffer.length / 1024)}KB, dominant color channel: ${dominantChannel.mean.toFixed(2)}`;
      
      // OCR text extraction for text-heavy images
      try {
        // Dynamic import for OCR (Tesseract.js)
        const { createWorker } = await import('tesseract.js');
        const worker = await createWorker('eng');
        const { data: { text } } = await worker.recognize(buffer);
        await worker.terminate();
        
        if (text && text.trim().length > 10) {
          ocrText = text.trim();
          analysisResult += `\n\nExtracted Text: ${ocrText}`;
        }
      } catch (ocrError) {
        // OCR failed, continue without text extraction
        analysisResult += '\n\nOCR text extraction not available';
      }
      
      const content = analysisResult || `[Image: ${metadata.width}x${metadata.height} ${metadata.format}]`;
      
      return {
        content,
        metadata: {
          url,
          title: `Image (${metadata.format?.toUpperCase()})`,
          contentType: `image/${metadata.format}`,
          wordCount: ocrText ? ocrText.split(/\s+/).length : 0,
          extractedAt: new Date().toISOString(),
          imageInfo: {
            width: metadata.width,
            height: metadata.height,
            format: metadata.format,
            size: buffer.length,
            hasText: ocrText.length > 0,
            extractedText: ocrText || undefined
          }
        }
      };
    } catch (error) {
      throw new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  synthesizeContent(results: any[], query?: string): string {
    if (results.length === 0) return '';
    
    if (results.length === 1) {
      return results[0].content;
    }

    // Multi-URL synthesis
    let synthesis = `# Content Synthesis from ${results.length} Sources\n\n`;
    
    results.forEach((result, index) => {
      synthesis += `## Source ${index + 1}: ${result.metadata.title || result.metadata.url}\n`;
      synthesis += `**URL:** ${result.metadata.url}\n`;
      synthesis += `**Type:** ${result.metadata.contentType}\n`;
      synthesis += `**Word Count:** ${result.metadata.wordCount}\n\n`;
      
      // Add excerpt
      const excerpt = result.content.length > 500 
        ? result.content 
        : result.content;
      synthesis += `${excerpt}\n\n---\n\n`;
    });

    return synthesis;
  }
}

// Export the processor instance
export const urlContextProcessor = new UrlContextProcessor();

// Main function for tool integration
export async function processUrlContext(
  urls: string | string[], 
  options: UrlContextOptions = {}
): Promise<UrlContextResult> {
  const urlArray = Array.isArray(urls) ? urls : [urls];
  
  // Validate URLs
  for (const url of urlArray) {
    try {
      new URL(url);
    } catch {
      return {
        success: false,
        error: `Invalid URL: ${url}`,
        insights: ['Please provide valid HTTP/HTTPS URLs']
      };
    }
  }

  return await urlContextProcessor.processUrls(urlArray, options);
}

// Synthesis helper
export async function synthesizeUrlContent(
  urls: string[], 
  query?: string, 
  options: UrlContextOptions = {}
): Promise<UrlContextResult> {
  const result = await processUrlContext(urls, options);
  
  if (result.success && result.data) {
    const synthesized = urlContextProcessor.synthesizeContent(result.data, query);
    return {
      ...result,
      data: [{
        content: synthesized,
        metadata: {
          url: 'synthesized',
          contentType: 'text/markdown',
          wordCount: synthesized.split(/\s+/).length,
          extractedAt: new Date().toISOString(),
          sourceCount: urls.length
        }
      }]
    };
  }
  
  return result;
}
