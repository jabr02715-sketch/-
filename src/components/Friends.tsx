import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDocs, doc, setDoc, deleteDoc, orderBy } from 'firebase/firestore';
import { Search, UserPlus, MessageCircle, UserCheck, X, Send, Loader2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

interface Friendship {
  id: string;
  users: string[];
  status: 'pending' | 'accepted';
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: any;
}

export const Friends: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [activeChat, setActiveChat] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;

    // Listen for friendships
    const q = query(collection(db, 'friendships'), where('users', 'array-contains', currentUser.uid));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const friendships = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Friendship));
      setPendingRequests(friendships.filter(f => f.status === 'pending' && f.users[1] === currentUser.uid));
      
      const acceptedFriendIds = friendships
        .filter(f => f.status === 'accepted')
        .map(f => f.users.find(uid => uid !== currentUser.uid)!);

      if (acceptedFriendIds.length > 0) {
        const usersQ = query(collection(db, 'users'), where('uid', 'in', acceptedFriendIds));
        const usersSnapshot = await getDocs(usersQ);
        setFriends(usersSnapshot.docs.map(doc => doc.data() as UserProfile));
      } else {
        setFriends([]);
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !activeChat) return;

    const q = query(
      collection(db, 'messages'),
      where('senderId', 'in', [currentUser.uid, activeChat.uid]),
      where('receiverId', 'in', [currentUser.uid, activeChat.uid]),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    });

    return () => unsubscribe();
  }, [currentUser, activeChat]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    try {
      const q = query(collection(db, 'users'), where('email', '==', searchQuery.trim()));
      const snapshot = await getDocs(q);
      setSearchResults(snapshot.docs.map(doc => doc.data() as UserProfile).filter(u => u.uid !== currentUser?.uid));
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendRequest = async (targetUser: UserProfile) => {
    if (!currentUser) return;
    const friendshipId = [currentUser.uid, targetUser.uid].sort().join('_');
    await setDoc(doc(db, 'friendships', friendshipId), {
      users: [currentUser.uid, targetUser.uid],
      status: 'pending',
      createdAt: serverTimestamp()
    });
    alert('تم إرسال طلب الصداقة!');
  };

  const acceptRequest = async (friendship: Friendship) => {
    await setDoc(doc(db, 'friendships', friendship.id), { status: 'accepted' }, { merge: true });
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentUser || !activeChat) return;
    await addDoc(collection(db, 'messages'), {
      senderId: currentUser.uid,
      receiverId: activeChat.uid,
      text: newMessage,
      createdAt: serverTimestamp()
    });
    setNewMessage('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 text-right" dir="rtl">
      <div className="p-4 bg-white border-b flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">تواصل مع الأصدقاء</h2>
        <User className="w-6 h-6 text-blue-600" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Search Section */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن صديق بالبريد الإلكتروني..."
              className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSearch}
              className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">نتائج البحث</h3>
              {searchResults.map(user => (
                <div key={user.uid} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-xl transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{user.displayName}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => sendRequest(user)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                  >
                    <UserPlus className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">طلبات صداقة معلقة</h3>
            {pendingRequests.map(req => (
              <div key={req.id} className="bg-blue-50 p-4 rounded-2xl flex items-center justify-between border border-blue-100">
                <p className="text-sm font-medium text-blue-800">طلب جديد من مستخدم</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => acceptRequest(req)}
                    className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700"
                  >
                    <UserCheck className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Friends List */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">قائمة الأصدقاء</h3>
          {friends.length === 0 ? (
            <div className="text-center py-10 text-slate-400">لا يوجد أصدقاء بعد</div>
          ) : (
            <div className="grid gap-3">
              {friends.map(friend => (
                <button
                  key={friend.uid}
                  onClick={() => setActiveChat(friend)}
                  className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all border border-slate-100 text-right w-full"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                      <User className="w-7 h-7 text-slate-600" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{friend.displayName}</p>
                      <p className="text-xs text-green-500 font-medium">متصل</p>
                    </div>
                  </div>
                  <MessageCircle className="w-5 h-5 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Modal */}
      <AnimatePresence>
        {activeChat && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-50 bg-white flex flex-col"
          >
            <div className="p-4 bg-white border-b flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-slate-600" />
                </div>
                <div>
                  <p className="font-bold text-slate-800">{activeChat.displayName}</p>
                  <p className="text-xs text-slate-500">محادثة خاصة</p>
                </div>
              </div>
              <button
                onClick={() => setActiveChat(null)}
                className="p-2 hover:bg-slate-100 rounded-full"
              >
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col max-w-[80%]",
                    msg.senderId === currentUser?.uid ? "mr-auto items-start" : "ml-auto items-end"
                  )}
                >
                  <div className={cn(
                    "p-3 rounded-2xl text-sm",
                    msg.senderId === currentUser?.uid 
                      ? "bg-blue-600 text-white rounded-tr-none" 
                      : "bg-white text-slate-800 border border-slate-100 rounded-tl-none shadow-sm"
                  )}>
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.createdAt && format(msg.createdAt.toDate(), 'HH:mm')}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-white border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="اكتب رسالة..."
                  className="flex-1 px-4 py-2 bg-slate-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                />
                <button
                  onClick={sendMessage}
                  className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
