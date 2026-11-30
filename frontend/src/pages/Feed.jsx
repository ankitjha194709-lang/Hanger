import React, { useState, useRef } from 'react';
import { TicketCard, MonoLabel, Button } from '../components/hanger/ui';
import { Image as ImageIcon, Video, Send, Heart, MessageSquare, Share2, MoreHorizontal, User, X, Radio, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useComms } from '../context/CommsContext';

// Initial Mock Data
const INITIAL_POSTS = [
  {
    id: 1,
    author: 'Rahul Das',
    role: 'Admin',
    timestamp: '2 hours ago',
    content: 'Just closed a massive group booking for the Singapore summit! Huge thanks to the operations team for the quick turnaround on the visas. ✈️🌟',
    media: null,
    likes: 12,
    comments: [
      { id: 101, author: 'Hani Das', text: 'Great job! That was a complex one.', time: '1 hr ago' }
    ],
    likedByMe: false
  },
  {
    id: 2,
    author: 'Bani',
    role: 'Senior Agent',
    timestamp: '5 hours ago',
    content: 'Anyone else noticing a huge spike in European summer requests? We might need to look at blocking some early group fares with Qatar Airways.',
    media: null,
    likes: 8,
    comments: [],
    likedByMe: true
  }
];

export default function Feed() {
  const { user } = useAuth();
  const { channels: DESK_CHANNELS, sendMessage } = useComms();
  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [newPostText, setNewPostText] = useState('');
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [activeCommentPost, setActiveCommentPost] = useState(null);
  const [activeSharePost, setActiveSharePost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [activeDropdown, setActiveDropdown] = useState(null);
  const fileInputRef = useRef(null);

  const currentUser = user?.name || 'Rahul Das';
  const currentRole = user?.role || 'Admin';

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    
    reader.onloadend = () => {
      setMediaPreview(reader.result);
      setMediaType(isVideo ? 'video' : 'image');
    };
    reader.readAsDataURL(file);
  };

  const handlePostSubmit = () => {
    if (!newPostText.trim() && !mediaPreview) return;

    const newPost = {
      id: Date.now(),
      author: currentUser,
      role: currentRole,
      timestamp: 'Just now',
      content: newPostText,
      media: mediaPreview,
      mediaType: mediaType,
      likes: 0,
      comments: [],
      likedByMe: false
    };

    setPosts([newPost, ...posts]);
    setNewPostText('');
    setMediaPreview(null);
    setMediaType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deletePost = (postId) => {
    if (currentRole !== 'Admin') return;
    setPosts(posts.filter(p => p.id !== postId));
  };

  const toggleLike = (postId) => {
    setPosts(posts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          likedByMe: !post.likedByMe,
          likes: post.likedByMe ? post.likes - 1 : post.likes + 1
        };
      }
      return post;
    }));
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    if (!commentText.trim() || !activeCommentPost) return;

    setPosts(posts.map(post => {
      if (post.id === activeCommentPost.id) {
        return {
          ...post,
          comments: [...post.comments, {
            id: Date.now(),
            author: currentUser,
            text: commentText,
            time: 'Just now'
          }]
        };
      }
      return post;
    }));
    
    // Update the active post so the modal shows the new comment immediately
    setActiveCommentPost(prev => ({
      ...prev,
      comments: [...prev.comments, {
        id: Date.now(),
        author: currentUser,
        text: commentText,
        time: 'Just now'
      }]
    }));
    
    setCommentText('');
  };

  const shareToComms = (channelName) => {
    if (!activeSharePost) return;
    
    const channelId = DESK_CHANNELS.find(c => c.name === channelName)?.id;
    if (!channelId) return;

    const messageText = `Check out this post from ${activeSharePost.author}:\n\n"${activeSharePost.content}"`;
    sendMessage(channelId, messageText, currentUser);
    
    alert(`Shared post to #${channelName}!`);
    setActiveSharePost(null);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6 h-full flex flex-col overflow-y-auto custom-scrollbar">
      
      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold tracking-signage text-foreground uppercase">Agency Feed</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Share updates, wins, and insights with the team.</p>
      </header>

      {/* Post Composer */}
      <TicketCard className="mb-8 overflow-hidden p-0 shrink-0">
        <div className="p-4 border-b border-border bg-muted/40">
          <textarea
            className="w-full bg-transparent resize-none outline-none text-foreground placeholder:text-muted-foreground min-h-[80px]"
            placeholder="What's happening in the agency?"
            value={newPostText}
            onChange={(e) => setNewPostText(e.target.value)}
          />
          
          {mediaPreview && (
            <div className="relative mt-3 rounded-md overflow-hidden bg-black/5 border border-border">
              <button 
                onClick={() => { setMediaPreview(null); setMediaType(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70 z-10 transition-colors"
              >
                <X size={16} />
              </button>
              {mediaType === 'video' ? (
                <video src={mediaPreview} controls className="w-full max-h-[300px] object-contain bg-black/10" />
              ) : (
                <img src={mediaPreview} alt="Preview" className="w-full max-h-[300px] object-contain bg-black/10" />
              )}
            </div>
          )}
        </div>
        
        <div className="px-4 py-3 bg-card flex items-center justify-between">
          <div className="flex gap-2">
            <input 
              type="file" 
              accept="image/*,video/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-md transition-colors"
              title="Attach Image or Video"
            >
              <ImageIcon size={20} />
            </button>
          </div>
          <Button onClick={handlePostSubmit} disabled={!newPostText.trim() && !mediaPreview}>
            <Send size={16} className="mr-2" />
            Post
          </Button>
        </div>
      </TicketCard>

      {/* Feed Stream */}
      <div className="space-y-6 pb-12">
        {posts.map(post => (
          <TicketCard key={post.id} className="overflow-hidden p-0 shrink-0">
            {/* Post Header */}
            <div className="p-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-mono text-primary font-bold">
                  {post.author.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-foreground">{post.author}</div>
                  <div className="text-xs text-muted-foreground flex gap-2 items-center">
                    <span className="font-mono text-[10px] uppercase">{post.role}</span>
                    <span>•</span>
                    <span>{post.timestamp}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-1 items-center relative">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === post.id ? null : post.id)}
                  className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted"
                >
                  <MoreHorizontal size={20} />
                </button>
                {activeDropdown === post.id && (
                  <div className="absolute top-full mt-1 right-0 bg-card border border-border rounded-md shadow-lg z-10 w-36 overflow-hidden animate-in fade-in zoom-in duration-150">
                    {currentRole === 'Admin' && (
                      <button 
                        onClick={() => { deletePost(post.id); setActiveDropdown(null); }}
                        className="w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-muted flex items-center gap-2 font-medium transition-colors"
                      >
                        <Trash2 size={16} />
                        Delete Post
                      </button>
                    )}
                    <button 
                      onClick={() => setActiveDropdown(null)}
                      className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-muted flex items-center gap-2 transition-colors"
                    >
                      <Share2 size={16} className="text-muted-foreground" />
                      Copy Link
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Post Content */}
            <div className="px-4 pb-3">
              <p className="text-foreground whitespace-pre-wrap">{post.content}</p>
            </div>
            
            {/* Post Media */}
            {post.media && (
              <div className="w-full border-y border-border bg-black/5">
                {post.mediaType === 'video' ? (
                  <video src={post.media} controls className="w-full max-h-[500px] object-contain" />
                ) : (
                  <img src={post.media} alt="Post Attachment" className="w-full max-h-[500px] object-contain" />
                )}
              </div>
            )}

            {/* Post Stats */}
            {(post.likes > 0 || post.comments.length > 0) && (
              <div className="px-4 py-2 border-t border-border/50 text-xs text-muted-foreground flex justify-between">
                <div>{post.likes} Likes</div>
                <div>{post.comments.length} Comments</div>
              </div>
            )}

            {/* Post Actions */}
            <div className="px-2 py-2 border-t border-border flex gap-1 bg-muted/20">
              <button 
                onClick={() => toggleLike(post.id)}
                className={`flex-1 py-2 rounded-md flex items-center justify-center gap-2 text-sm font-medium transition-colors ${post.likedByMe ? 'text-primary' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
              >
                <Heart size={18} className={post.likedByMe ? 'fill-primary' : ''} />
                Like
              </button>
              <button 
                onClick={() => setActiveCommentPost(post)}
                className="flex-1 py-2 rounded-md flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
              >
                <MessageSquare size={18} />
                Comment
              </button>
              <button 
                onClick={() => setActiveSharePost(post)}
                className="flex-1 py-2 rounded-md flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
              >
                <Share2 size={18} />
                Share
              </button>
            </div>
          </TicketCard>
        ))}
      </div>

      {/* Comment Modal */}
      {activeCommentPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <TicketCard className="w-full max-w-md flex flex-col max-h-[80vh] overflow-hidden p-0 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-border bg-card">
              <h3 className="font-semibold">Comments</h3>
              <button onClick={() => setActiveCommentPost(null)} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/10 custom-scrollbar">
              {activeCommentPost.comments.length === 0 ? (
                <div className="text-center text-muted-foreground py-8 text-sm">
                  No comments yet. Be the first to start the conversation!
                </div>
              ) : (
                activeCommentPost.comments.map(comment => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                      {comment.author.charAt(0)}
                    </div>
                    <div className="bg-card border border-border p-3 rounded-md flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-bold">{comment.author}</span>
                        <span className="text-[10px] text-muted-foreground">{comment.time}</span>
                      </div>
                      <p className="text-sm text-foreground">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-4 bg-card border-t border-border">
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input 
                  type="text" 
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..." 
                  className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/40"
                  autoFocus
                />
                <Button type="submit" disabled={!commentText.trim()}>
                  <Send size={16} />
                </Button>
              </form>
            </div>
          </TicketCard>
        </div>
      )}

      {/* Share Modal */}
      {activeSharePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <TicketCard className="w-full max-w-sm flex flex-col p-0 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between p-4 border-b border-border bg-card">
              <h3 className="font-semibold flex items-center gap-2"><Share2 size={18} className="text-primary"/> Share to Desk Comms</h3>
              <button onClick={() => setActiveSharePost(null)} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              <p className="text-sm text-muted-foreground mb-4">Select a channel to share this post to:</p>
              {DESK_CHANNELS.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => shareToComms(channel.name)}
                  className="w-full text-left px-4 py-3 rounded-md border border-border bg-card hover:bg-muted hover:border-primary/30 transition-colors flex items-center gap-3"
                >
                  <Radio size={18} className="text-muted-foreground" />
                  <span className="font-medium">#{channel.name}</span>
                </button>
              ))}
            </div>
          </TicketCard>
        </div>
      )}
    </div>
  );
}
