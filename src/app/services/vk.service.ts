import { Injectable } from '@angular/core';

interface VkPost {
  id: number;
  text: string;
  shortText: string;
  date: string;
  image: string;
  images: string[];
  hasImage: boolean;
  url: string;
  isLong: boolean;
  hashtags: string[];
}

@Injectable({
  providedIn: 'root'
})
export class VkService {
  private cachedPosts: VkPost[] = [];
  private cacheTime = 0;
  
  private groupId = -217051989;
  private groupUrl = 'https://vk.ru/appleberryenglishschool';
  private accessToken = '96f77e7296f77e7296f77e727495b6c4ba996f796f77e72fcc62ebbb990061b01f6dba5';

  async getPosts(): Promise<VkPost[]> {
    if (this.cachedPosts.length > 0 && Date.now() - this.cacheTime < 300000) {
      return this.cachedPosts;
    }

    try {
      const data = await this.jsonpRequest(
        `https://api.vk.com/method/wall.get?owner_id=${this.groupId}&count=20&filter=all&access_token=${this.accessToken}&v=5.199`
      );
      
      if (!data || !data.response) {
        const proxyData = await this.proxyRequest();
        if (proxyData?.response) {
          return this.processItems(proxyData.response.items || []);
        }
        return this.cachedPosts;
      }
      
      return this.processItems(data.response.items || []);
    } catch (error) {
      console.error('Error:', error);
      return this.cachedPosts;
    }
  }

  private processItems(items: any[]): VkPost[] {
    this.cachedPosts = items.map((item: any) => {
      const text = item.text || 'Без текста';
      let hashtags = this.extractHashtags(text);
      if (hashtags.length === 0) hashtags = ['Блог'];
      
      const images = this.getAllImages(item.attachments);
      
      return {
        id: item.id,
        text: text,
        shortText: text.length > 150 ? text.substring(0, 150) + '...' : text,
        date: new Date(item.date * 1000).toLocaleDateString('ru-RU', {
          day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }),
        image: images[0] || '',
        images: images,
        hasImage: images.length > 0,
        url: `${this.groupUrl}?w=wall${this.groupId}_${item.id}`,
        isLong: text.length > 150,
        hashtags: hashtags
      };
    });
    this.cacheTime = Date.now();
    return this.cachedPosts;
  }

  private getAllImages(attachments: any[]): string[] {
    if (!attachments?.length) return [];
    const images: string[] = [];
    attachments.forEach((item: any) => {
      if (item.type === 'photo' && item.photo?.sizes) {
        const max = item.photo.sizes.reduce((a: any, b: any) => 
          (a.width * a.height > b.width * b.height) ? a : b
        );
        if (max.url) images.push(max.url);
      }
    });
    return images;
  }

  private jsonpRequest(url: string): Promise<any> {
    return new Promise((resolve) => {
      const callbackName = 'vkCallback_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
      const script = document.createElement('script');
      let resolved = false;
      
      (window as any)[callbackName] = (data: any) => {
        if (!resolved) {
          resolved = true;
          delete (window as any)[callbackName];
          if (script.parentNode) script.parentNode.removeChild(script);
          resolve(data);
        }
      };
      
      script.src = url + '&callback=' + callbackName;
      script.onerror = () => {
        if (!resolved) {
          resolved = true;
          delete (window as any)[callbackName];
          if (script.parentNode) script.parentNode.removeChild(script);
          resolve(null);
        }
      };
      
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          delete (window as any)[callbackName];
          if (script.parentNode) script.parentNode.removeChild(script);
          resolve(null);
        }
      }, 5000);
      
      document.body.appendChild(script);
    });
  }

  private async proxyRequest(): Promise<any> {
    try {
      const vkUrl = `https://api.vk.com/method/wall.get?owner_id=${this.groupId}&count=20&filter=all&access_token=${this.accessToken}&v=5.199`;
      const response = await fetch(`https://corsproxy.io/?${encodeURIComponent(vkUrl)}`);
      return await response.json();
    } catch {
      return null;
    }
  }

  async getPostsByHashtag(hashtag: string): Promise<VkPost[]> {
    const allPosts = await this.getPosts();
    return allPosts.filter(post => post.hashtags.includes(hashtag));
  }

  extractHashtags(text: string): string[] {
    const hashtags: string[] = [];
    const regex = /#([\wа-яё]+)/gi;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const tag = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
      hashtags.push(tag);
    }
    return hashtags;
  }
}