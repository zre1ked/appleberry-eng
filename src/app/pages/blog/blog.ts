import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { VkService } from '../../services/vk.service';

@Component({
  selector: 'app-blog',
  standalone: false,
  templateUrl: './blog.html',
  styleUrl: './blog.scss'
})
export class Blog implements OnInit {
  blogPosts: any[] = [];
  colleaguesPosts: any[] = [];
  parentsPosts: any[] = [];
  studentsPosts: any[] = [];
  inclusivePosts: any[] = [];
  newsPosts: any[] = [];
  
  isLoading = true;
  activeTab: 'blog' | 'colleagues' | 'parents' | 'students' | 'inclusive' | 'news' = 'blog';
  
  selectedPost: any = null;
  selectedImageIndex = 0;

  tabs = [
    { id: 'blog' as const, label: 'Блог', hashtag: 'Блог', icon: '📝' },
    { id: 'colleagues' as const, label: 'Коллегам', hashtag: 'Коллегам', icon: '👥' },
    { id: 'parents' as const, label: 'Родителям', hashtag: 'Родителям', icon: '👨‍👩‍👧‍👦' },
    { id: 'students' as const, label: 'Ученикам', hashtag: 'Ученикам', icon: '🎓' },
    { id: 'inclusive' as const, label: 'Особенные дети', hashtag: 'ОсобенныеДети', icon: '💙' },
    { id: 'news' as const, label: 'Новости', hashtag: '', icon: '📰' }
  ];

  constructor(private cdr: ChangeDetectorRef, private vkService: VkService) {}

  ngOnInit() {
    this.loadAllPosts();
  }

  async loadAllPosts() {
    this.isLoading = true;
    this.cdr.detectChanges();
    
    try {
      this.blogPosts = await this.vkService.getPostsByHashtag('Блог');
      this.colleaguesPosts = await this.vkService.getPostsByHashtag('Коллегам');
      this.parentsPosts = await this.vkService.getPostsByHashtag('Родителям');
      this.studentsPosts = await this.vkService.getPostsByHashtag('Ученикам');
      this.inclusivePosts = await this.vkService.getPostsByHashtag('ОсобенныеДети');
      this.newsPosts = await this.loadNews();
    } catch (err) {
      console.error('Error loading posts:', err);
    }
    
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  async loadNews(): Promise<any[]> {
    try {
      const response = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https://admsurgut.ru/rss/news');
      const data = await response.json();
      
      if (data.items) {
        return data.items.map((item: any) => ({
          id: Math.random(),
          text: item.description?.replace(/<[^>]*>/g, '').substring(0, 300) || 'Без текста',
          shortText: item.title || 'Без заголовка',
          date: new Date(item.pubDate).toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric'
          }),
          image: item.thumbnail || '',
          images: item.thumbnail ? [item.thumbnail] : [],
          hasImage: !!item.thumbnail,
          hasVideos: false,
          url: item.link || '#',
          isLong: false,
          hashtags: []
        }));
      }
      return [];
    } catch (err) {
      console.error('Error loading news:', err);
      return [];
    }
  }

  get currentPosts() {
    switch (this.activeTab) {
      case 'blog': return this.blogPosts;
      case 'colleagues': return this.colleaguesPosts;
      case 'parents': return this.parentsPosts;
      case 'students': return this.studentsPosts;
      case 'inclusive': return this.inclusivePosts;
      case 'news': return this.newsPosts;
      default: return [];
    }
  }

  get currentHashtag() {
    const tab = this.tabs.find(t => t.id === this.activeTab);
    return tab?.hashtag || '';
  }

  setTab(tab: 'blog' | 'colleagues' | 'parents' | 'students' | 'inclusive' | 'news') {
    this.activeTab = tab;
  }

  openPost(post: any) {
    this.selectedPost = post;
    this.selectedImageIndex = 0;
    document.body.style.overflow = 'hidden';
  }

  closePost() {
    this.selectedPost = null;
    document.body.style.overflow = '';
  }

  nextImage() {
    if (this.selectedPost?.images?.length) {
      this.selectedImageIndex = (this.selectedImageIndex + 1) % this.selectedPost.images.length;
    }
  }

  prevImage() {
    if (this.selectedPost?.images?.length) {
      this.selectedImageIndex = (this.selectedImageIndex - 1 + this.selectedPost.images.length) % this.selectedPost.images.length;
    }
  }

  selectImage(index: number) {
    this.selectedImageIndex = index;
  }
}