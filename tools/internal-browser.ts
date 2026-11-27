import { chromium, Browser, Page } from 'playwright';
import { promises as fs } from 'fs';
import * as path from 'path';

/**
 * Internal Browser Manager
 * Replaces the MCP server-based cognitive browser with internal tools
 * to avoid conflicts with the main Cognitive Architect MCP server
 */
class InternalBrowserManager {
  private static instance: InternalBrowserManager | null = null;
  private browser: Browser | null = null;
  private page: Page | null = null;
  private pages: Map<string, Page> = new Map();
  private sessions: Map<string, any> = new Map();
  private isInitialized = false;
  private defaultTimeout = 30000;

  private constructor() {}

  public static getInstance(): InternalBrowserManager {
    if (!InternalBrowserManager.instance) {
      InternalBrowserManager.instance = new InternalBrowserManager();
    }
    return InternalBrowserManager.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      this.page = await this.browser.newPage();
      this.isInitialized = true;
    } catch (error: any) {
      throw new Error(`Failed to initialize browser: ${error.message}`);
    }
  }

  public async ensureInitialized(): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }

  public getPage(): Page | null {
    return this.page;
  }

  public async close(): Promise<void> {
    if (this.page) {
      await this.page.close();
      this.page = null;
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
    this.isInitialized = false;
  }
}

// Browser action interfaces
interface BrowserActionResult {
  success: boolean;
  data?: any;
  error?: string;
  timestamp: string;
  processing_time_ms?: number;
  insights?: string[];
  recommendations?: string[];
}

interface NavigateArgs {
  url: string;
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle';
  timeout?: number;
}

interface ClickArgs {
  selector: string;
  timeout?: number;
  force?: boolean;
}

interface TypeArgs {
  selector: string;
  text: string;
  delay?: number;
  clear?: boolean;
}

interface ScreenshotArgs {
  path?: string;
  fullPage?: boolean;
  quality?: number;
  type?: 'png' | 'jpeg';
}

interface EvaluateArgs {
  code: string;
  args?: any[];
}

interface GetElementArgs {
  selector: string;
  property: string;
}

interface FormFillArgs {
  formSelector?: string;
  fields: Array<{
    selector: string;
    value: string;
    type?: 'text' | 'select' | 'checkbox' | 'radio' | 'file';
  }>;
  submitSelector?: string;
  waitForNavigation?: boolean;
}

interface TabManagementArgs {
  action: 'create' | 'switch' | 'close' | 'list';
  tabId?: string;
  url?: string;
}

interface SessionArgs {
  action: 'save' | 'load' | 'clear' | 'list';
  sessionId?: string;
  data?: any;
}

interface WaitForElementArgs {
  selector: string;
  state?: 'visible' | 'hidden' | 'attached' | 'detached';
  timeout?: number;
}

interface ScrollArgs {
  selector?: string;
  x?: number;
  y?: number;
  behavior?: 'auto' | 'smooth';
}

// Internal browser tools implementation
export async function navigateToURL(args: NavigateArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const response = await page.goto(args.url, {
      waitUntil: args.waitUntil || 'load',
      timeout: args.timeout || 30000
    });

    const title = await page.title();
    const url = page.url();
    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        title,
        url,
        status: response?.status(),
        ok: response?.ok()
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Successfully navigated to ${url}`,
        `Page title: ${title}`,
        `Response status: ${response?.status()}`
      ],
      recommendations: [
        'Check page load time for performance optimization',
        'Verify all critical elements are loaded before interaction'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Check if URL is accessible',
        'Verify network connectivity',
        'Consider increasing timeout for slow-loading pages'
      ]
    };
  }
}

export async function clickElement(args: ClickArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    await page.click(args.selector, {
      timeout: args.timeout || 30000,
      force: args.force || false
    });

    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        selector: args.selector,
        clicked: true
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Successfully clicked element: ${args.selector}`,
        `Click completed in ${processingTime}ms`
      ],
      recommendations: [
        'Wait for any resulting page changes to complete',
        'Verify the click triggered the expected action'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Verify the selector exists on the page',
        'Check if element is visible and clickable',
        'Consider using force: true for hidden elements'
      ]
    };
  }
}

export async function typeText(args: TypeArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    if (args.clear) {
      await page.fill(args.selector, '');
    }

    await page.type(args.selector, args.text, {
      delay: args.delay || 0
    });

    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        selector: args.selector,
        text: args.text,
        typed: true
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Successfully typed text into: ${args.selector}`,
        `Text length: ${args.text.length} characters`,
        `Typing completed in ${processingTime}ms`
      ],
      recommendations: [
        'Verify the text was entered correctly',
        'Check for any input validation messages'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Verify the input element exists and is editable',
        'Check if the element is focused before typing',
        'Consider using fill() instead of type() for faster input'
      ]
    };
  }
}

export async function getPageContent(): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const content = await page.content();
    const title = await page.title();
    const url = page.url();
    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        content,
        title,
        url,
        contentLength: content.length
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Retrieved page content (${content.length} characters)`,
        `Page title: ${title}`,
        `Current URL: ${url}`
      ],
      recommendations: [
        'Parse the content for specific elements or data',
        'Consider using specific selectors for targeted content extraction'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Ensure the page is fully loaded',
        'Check if navigation to a page was successful'
      ]
    };
  }
}

export async function getScreenshot(args: ScreenshotArgs = {}): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const screenshotOptions: any = {
      fullPage: args.fullPage || false,
      type: args.type || 'png'
    };

    if (args.quality && args.type === 'jpeg') {
      screenshotOptions.quality = args.quality;
    }

    if (args.path) {
      screenshotOptions.path = args.path;
      await page.screenshot(screenshotOptions);
    }

    const buffer = await page.screenshot(screenshotOptions);
    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        screenshot: buffer.toString('base64'),
        path: args.path,
        size: buffer.length,
        type: args.type || 'png'
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Screenshot captured (${buffer.length} bytes)`,
        `Format: ${args.type || 'png'}`,
        args.path ? `Saved to: ${args.path}` : 'Returned as base64'
      ],
      recommendations: [
        'Use screenshots for visual verification',
        'Consider fullPage: true for complete page capture'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Ensure the page is loaded before taking screenshot',
        'Check file path permissions if saving to disk'
      ]
    };
  }
}

export async function getElementProperty(args: GetElementArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const value = await page.$eval(args.selector, (el, prop) => {
      return (el as any)[prop];
    }, args.property);

    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        selector: args.selector,
        property: args.property,
        value
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Retrieved property '${args.property}' from ${args.selector}`,
        `Value type: ${typeof value}`,
        `Processing time: ${processingTime}ms`
      ],
      recommendations: [
        'Verify the property name is correct',
        'Check if the element supports the requested property'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Verify the selector matches an existing element',
        'Check if the property exists on the element',
        'Use getComputedStyles for CSS properties'
      ]
    };
  }
}

export async function getComputedStyles(args: { selector: string }): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const styles = await page.$eval(args.selector, (el) => {
      const computed = window.getComputedStyle(el);
      const styleObj: { [key: string]: string } = {};
      for (let i = 0; i < computed.length; i++) {
        const prop = computed[i];
        styleObj[prop] = computed.getPropertyValue(prop);
      }
      return styleObj;
    });

    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        selector: args.selector,
        styles,
        styleCount: Object.keys(styles).length
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `Retrieved ${Object.keys(styles).length} computed styles`,
        `Element selector: ${args.selector}`,
        `Processing time: ${processingTime}ms`
      ],
      recommendations: [
        'Filter styles to only those needed for your use case',
        'Use specific style properties for better performance'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Verify the selector matches an existing element',
        'Ensure the element is rendered in the DOM'
      ]
    };
  }
}

export async function evaluateJavaScript(args: EvaluateArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.ensureInitialized();
    const page = browserManager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const result = await page.evaluate(args.code, ...(args.args || []));
    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        code: args.code,
        result,
        resultType: typeof result
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        `JavaScript executed successfully`,
        `Result type: ${typeof result}`,
        `Execution time: ${processingTime}ms`
      ],
      recommendations: [
        'Be cautious with untrusted JavaScript code',
        'Consider using page.$eval for element-specific operations'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Check JavaScript syntax and logic',
        'Ensure all referenced variables and functions exist',
        'Use try-catch blocks in complex JavaScript code'
      ]
    };
  }
}

export async function closeBrowser(): Promise<BrowserActionResult> {
  const startTime = Date.now();
  const browserManager = InternalBrowserManager.getInstance();
  
  try {
    await browserManager.close();
    const processingTime = Date.now() - startTime;

    return {
      success: true,
      data: {
        closed: true
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: processingTime,
      insights: [
        'Browser closed successfully',
        `Cleanup completed in ${processingTime}ms`
      ],
      recommendations: [
        'Browser will need to be reinitialized for future operations',
        'Consider keeping browser open for multiple operations'
      ]
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      recommendations: [
        'Browser may already be closed',
        'Check for any remaining browser processes'
      ]
    };
  }
}

// Export the browser manager for direct access if needed
export { InternalBrowserManager };

// Legacy compatibility function
export function getBrowserPage(): Page | null {
  const manager = InternalBrowserManager.getInstance();
  return manager.getPage();
}

// Enhanced Browser Automation Functions

/**
 * Fill out forms with advanced field type support
 */
export async function fillForm(args: FormFillArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  
  try {
    const manager = InternalBrowserManager.getInstance();
    await manager.ensureInitialized();
    const page = manager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const insights: string[] = [];
    const recommendations: string[] = [];

    // Wait for form if selector provided
    if (args.formSelector) {
      await page.waitForSelector(args.formSelector, { timeout: manager['defaultTimeout'] });
      insights.push(`Form container found: ${args.formSelector}`);
    }

    // Fill each field based on type
    for (const field of args.fields) {
      try {
        await page.waitForSelector(field.selector, { timeout: 5000 });
        
        switch (field.type || 'text') {
          case 'text':
            await page.fill(field.selector, field.value);
            break;
          case 'select':
            await page.selectOption(field.selector, field.value);
            break;
          case 'checkbox':
            const isChecked = await page.isChecked(field.selector);
            const shouldCheck = field.value.toLowerCase() === 'true' || field.value === '1';
            if (isChecked !== shouldCheck) {
              await page.check(field.selector);
            }
            break;
          case 'radio':
            await page.check(field.selector);
            break;
          case 'file':
            await page.setInputFiles(field.selector, field.value);
            break;
          default:
            await page.fill(field.selector, field.value);
        }
        
        insights.push(`Filled ${field.type || 'text'} field: ${field.selector}`);
      } catch (fieldError) {
        recommendations.push(`Failed to fill field ${field.selector}: ${fieldError}`);
      }
    }

    // Submit form if requested
    if (args.submitSelector) {
      if (args.waitForNavigation) {
        await Promise.all([
          page.waitForNavigation({ timeout: manager['defaultTimeout'] }),
          page.click(args.submitSelector)
        ]);
        insights.push('Form submitted with navigation wait');
      } else {
        await page.click(args.submitSelector);
        insights.push('Form submitted');
      }
    }

    return {
      success: true,
      data: {
        fieldsProcessed: args.fields.length,
        submitted: !!args.submitSelector
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      insights,
      recommendations
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Form filling failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime
    };
  }
}

/**
 * Advanced tab management
 */
export async function manageTab(args: TabManagementArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  
  try {
    const manager = InternalBrowserManager.getInstance();
    await manager.ensureInitialized();
    
    const insights: string[] = [];
    let data: any = {};

    switch (args.action) {
      case 'create':
        const browser = manager['browser'];
        if (!browser) throw new Error('Browser not available');
        
        const newPage = await browser.newPage();
        const tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        manager['pages'].set(tabId, newPage);
        
        if (args.url) {
          await newPage.goto(args.url, { waitUntil: 'domcontentloaded' });
          insights.push(`Navigated new tab to: ${args.url}`);
        }
        
        data = { tabId, url: args.url || 'about:blank' };
        insights.push(`Created new tab: ${tabId}`);
        break;

      case 'switch':
        if (!args.tabId) throw new Error('Tab ID required for switch action');
        
        const targetPage = manager['pages'].get(args.tabId);
        if (!targetPage) throw new Error(`Tab not found: ${args.tabId}`);
        
        manager['page'] = targetPage;
        await targetPage.bringToFront();
        
        data = { activeTabId: args.tabId };
        insights.push(`Switched to tab: ${args.tabId}`);
        break;

      case 'close':
        if (!args.tabId) throw new Error('Tab ID required for close action');
        
        const pageToClose = manager['pages'].get(args.tabId);
        if (!pageToClose) throw new Error(`Tab not found: ${args.tabId}`);
        
        await pageToClose.close();
        manager['pages'].delete(args.tabId);
        
        // Switch to another tab if current was closed
        if (manager['page'] === pageToClose) {
          const remainingTabs = Array.from(manager['pages'].values());
          manager['page'] = remainingTabs.length > 0 ? remainingTabs[0] : null;
        }
        
        data = { closedTabId: args.tabId };
        insights.push(`Closed tab: ${args.tabId}`);
        break;

      case 'list':
        const tabs = Array.from(manager['pages'].entries()).map(([id, page]) => ({
          id,
          url: page.url(),
          title: page.url() // Could be enhanced to get actual title
        }));
        
        data = { tabs, count: tabs.length };
        insights.push(`Listed ${tabs.length} open tabs`);
        break;

      default:
        throw new Error(`Unknown tab action: ${args.action}`);
    }

    return {
      success: true,
      data,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      insights
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Tab management failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime
    };
  }
}

/**
 * Session persistence management
 */
export async function manageSession(args: SessionArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  
  try {
    const manager = InternalBrowserManager.getInstance();
    const insights: string[] = [];
    let data: any = {};

    switch (args.action) {
      case 'save':
        if (!args.sessionId) throw new Error('Session ID required for save action');
        
        await manager.ensureInitialized();
        const page = manager.getPage();
        if (!page) throw new Error('No active page to save session from');
        
        // Collect session data
        const sessionData = {
          url: page.url(),
          cookies: await page.context().cookies(),
          localStorage: await page.evaluate(() => JSON.stringify(localStorage)),
          sessionStorage: await page.evaluate(() => JSON.stringify(sessionStorage)),
          timestamp: new Date().toISOString(),
          customData: args.data || {}
        };
        
        manager['sessions'].set(args.sessionId, sessionData);
        
        data = { sessionId: args.sessionId, saved: true };
        insights.push(`Session saved: ${args.sessionId}`);
        break;

      case 'load':
        if (!args.sessionId) throw new Error('Session ID required for load action');
        
        const savedSession = manager['sessions'].get(args.sessionId);
        if (!savedSession) throw new Error(`Session not found: ${args.sessionId}`);
        
        await manager.ensureInitialized();
        const loadPage = manager.getPage();
        if (!loadPage) throw new Error('No active page to load session into');
        
        // Restore session data
        if (savedSession.cookies && savedSession.cookies.length > 0) {
          await loadPage.context().addCookies(savedSession.cookies);
        }
        
        if (savedSession.url) {
          await loadPage.goto(savedSession.url, { waitUntil: 'domcontentloaded' });
        }
        
        if (savedSession.localStorage) {
          await loadPage.evaluate((localStorageData) => {
            const data = JSON.parse(localStorageData);
            for (const [key, value] of Object.entries(data)) {
              localStorage.setItem(key, value as string);
            }
          }, savedSession.localStorage);
        }
        
        if (savedSession.sessionStorage) {
          await loadPage.evaluate((sessionStorageData) => {
            const data = JSON.parse(sessionStorageData);
            for (const [key, value] of Object.entries(data)) {
              sessionStorage.setItem(key, value as string);
            }
          }, savedSession.sessionStorage);
        }
        
        data = { sessionId: args.sessionId, loaded: true, session: savedSession };
        insights.push(`Session loaded: ${args.sessionId}`);
        break;

      case 'clear':
        if (args.sessionId) {
          manager['sessions'].delete(args.sessionId);
          data = { sessionId: args.sessionId, cleared: true };
          insights.push(`Session cleared: ${args.sessionId}`);
        } else {
          const count = manager['sessions'].size;
          manager['sessions'].clear();
          data = { clearedCount: count };
          insights.push(`All ${count} sessions cleared`);
        }
        break;

      case 'list':
        const sessions = Array.from(manager['sessions'].entries()).map(([id, session]) => ({
          id,
          url: session.url,
          timestamp: session.timestamp,
          hasCustomData: !!session.customData
        }));
        
        data = { sessions, count: sessions.length };
        insights.push(`Listed ${sessions.length} saved sessions`);
        break;

      default:
        throw new Error(`Unknown session action: ${args.action}`);
    }

    return {
      success: true,
      data,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      insights
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Session management failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime
    };
  }
}

/**
 * Wait for elements with advanced conditions
 */
export async function waitForElement(args: WaitForElementArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  
  try {
    const manager = InternalBrowserManager.getInstance();
    await manager.ensureInitialized();
    const page = manager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const timeout = args.timeout || manager['defaultTimeout'];
    const state = args.state || 'visible';
    
    await page.waitForSelector(args.selector, { 
      state: state as any,
      timeout 
    });

    return {
      success: true,
      data: {
        selector: args.selector,
        state,
        found: true
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      insights: [`Element found in ${state} state: ${args.selector}`]
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Wait for element failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime
    };
  }
}

/**
 * Advanced scrolling with smooth behavior
 */
export async function scrollPage(args: ScrollArgs): Promise<BrowserActionResult> {
  const startTime = Date.now();
  
  try {
    const manager = InternalBrowserManager.getInstance();
    await manager.ensureInitialized();
    const page = manager.getPage();
    
    if (!page) {
      throw new Error('Browser page not available');
    }

    const insights: string[] = [];
    
    if (args.selector) {
      // Scroll to specific element
      await page.locator(args.selector).scrollIntoViewIfNeeded();
      insights.push(`Scrolled to element: ${args.selector}`);
    } else {
      // Scroll by coordinates
      const x = args.x || 0;
      const y = args.y || 0;
      const behavior = args.behavior || 'smooth';
      
      await page.evaluate(({ x, y, behavior }) => {
        window.scrollTo({ left: x, top: y, behavior: behavior as ScrollBehavior });
      }, { x, y, behavior });
      
      insights.push(`Scrolled to coordinates: (${x}, ${y}) with ${behavior} behavior`);
    }

    return {
      success: true,
      data: {
        scrolled: true,
        selector: args.selector,
        coordinates: { x: args.x, y: args.y }
      },
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime,
      insights
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Scroll failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      processing_time_ms: Date.now() - startTime
    };
  }
}