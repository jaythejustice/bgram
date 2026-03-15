/**
 * ============================================================================
 * AIZENGRAM - ENTERPRISE MASTER CONTROLLER (V7.0 EXHAUSTIVE)
 * ============================================================================
 * Architecture:
 * - Modular initialization
 * - Centralized State Management
 * - Defensive DOM Caching
 * - Real-time Firestore Sync Listeners
 * - Robust SPA Routing
 * - Follower/Following Logic
 * ============================================================================
 */

// ============================================================================
// 1. FIREBASE SDK IMPORTS
// ============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { 
    getAuth, 
    GoogleAuthProvider, 
    signInWithPopup, 
    signOut, 
    onAuthStateChanged, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc, 
    collection, 
    addDoc, 
    serverTimestamp, 
    onSnapshot, 
    query, 
    orderBy,
    arrayUnion,
    arrayRemove
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// ============================================================================
// 2. FIREBASE CONFIGURATION
// ============================================================================
const firebaseConfig = {
    apiKey: "AIzaSyDtTWrs0hPWyclYorQ1jxFJ_JPBSMnrjv4",
    authDomain: "aizengram.firebaseapp.com",
    projectId: "aizengram",
    storageBucket: "aizengram.firebasestorage.app",
    messagingSenderId: "101244739091",
    appId: "1:101244739091:web:030bae57cbdec05d50e9e6",
    measurementId: "G-W68VZ1NY6B"
};

// Initialize Firebase Services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

// ============================================================================
// 3. APPLICATION STATE MANAGEMENT
// ============================================================================
const AppState = {
    currentUser: null,
    currentChatUserId: null,
    isSignUpMode: false,
    viewingPublicProfileId: null,
    listeners: {
        profile: null,
        users: null,
        inbox: null,
        activeChat: null,
        publicProfile: null // Added listener for real-time updates on viewed profiles
    }
};

// ============================================================================
// 4. DEFENSIVE DOM CACHING
// ============================================================================
function getEl(id) {
    const el = document.getElementById(id);
    if (!el) console.warn(`[DOM Warning] Missing element: #${id}`);
    return el;
}

const DOM = {
    appContainer: getEl('app-container'),
    header: getEl('main-header'),
    bottomNav: getEl('bottom-nav'),
    settingsIcon: getEl('header-settings-icon'),
    toastContainer: getEl('toast-container'),
    offlineBanner: getEl('offline-banner'),

    screens: {
        auth: getEl('auth-screen'),
        setup: getEl('setup-overlay'),
        chats: getEl('chats-screen'),
        search: getEl('search-screen'),
        profile: getEl('profile-screen'),
        publicProfile: getEl('public-profile-screen'),
        dm: getEl('active-chat-screen'),
        settings: getEl('settings-screen')
    },

    nav: {
        chats: getEl('nav-chats'),
        search: getEl('nav-search'),
        profile: getEl('nav-profile')
    },

    auth: {
        googleBtn: getEl('google-login-btn'),
        logoutBtn: getEl('logout-btn'),
        loginForm: getEl('login-form'),
        emailInput: getEl('login-email'),
        passInput: getEl('login-password'),
        submitBtn: getEl('login-submit-btn'),
        toggleModeBtn: getEl('toggle-signup-btn'),
        setupForm: getEl('setup-form'),
        setupUsername: getEl('setup-username')
    },

    profile: {
        headerName: getEl('display-name'),
        headerHandle: getEl('display-handle'),
        headerBio: getEl('display-bio'),
        avatarDisplay: getEl('profile-avatar-display'),
        editBtn: getEl('edit-profile-btn'),
        shareBtn: getEl('share-profile-btn'),
        
        statPosts: getEl('stat-posts'),
        statFollowers: getEl('stat-followers'),
        statFollowing: getEl('stat-following'),

        editSection: getEl('edit-profile-section'),
        form: getEl('edit-profile-form'),
        inputPhoto: getEl('edit-photo-url'),
        inputName: getEl('edit-display-name'),
        inputUsername: getEl('edit-username'),
        inputBio: document.getElementById('edit-bio'), 
        inputGender: getEl('edit-gender'),
        inputDob: getEl('edit-dob'),
        saveBtn: getEl('save-profile-btn'),
        cancelBtn: getEl('cancel-edit-btn')
    },

    publicProfile: {
        closeBtn: getEl('close-public-profile-btn'),
        headerUsername: getEl('public-header-username'),
        avatar: getEl('public-avatar'),
        name: getEl('public-name'),
        handle: getEl('public-handle'),
        bio: getEl('public-bio'),
        statFollowers: getEl('public-followers'),
        statFollowing: getEl('public-following'),
        followBtn: getEl('public-follow-btn'),
        messageBtn: getEl('public-message-btn')
    },

    chat: {
        inboxContainer: getEl('chat-list-container'),
        skeletonLoader: getEl('chat-skeleton-loader'),
        emptyState: getEl('empty-chat-state'),
        
        backBtn: document.querySelector('.back-to-chats-btn'),
        headerName: getEl('active-chat-name'),
        headerAvatar: getEl('active-chat-avatar'),
        infoBtn: getEl('chat-info-btn'),
        msgHistory: getEl('message-history'),
        form: getEl('chat-form'),
        input: getEl('chat-text-input')
    },

    search: {
        input: getEl('search-input'),
        resultsContainer: getEl('search-results-container')
    },

    settings: {
        closeBtn: getEl('close-settings-btn'),
        darkModeToggle: getEl('dark-mode-toggle')
    }
};

// ============================================================================
// 5. UTILITY FUNCTIONS
// ============================================================================

function showToast(message, type = 'info') {
    if (!DOM.toastContainer) return;
    const toast = document.createElement('div');
    toast.classList.add('toast');
    if (type === 'error') {
        toast.style.borderBottom = '3px solid var(--danger)';
        toast.style.backgroundColor = '#fff';
        toast.style.color = 'var(--danger)';
    } else if (type === 'success') {
        toast.style.borderBottom = '3px solid var(--accent-blue)';
    }
    toast.textContent = message;
    DOM.toastContainer.appendChild(toast);
    requestAnimationFrame(() => {
        toast.style.transform = 'translateY(0) translateX(-50%)';
        toast.style.opacity = '1';
    });
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px) translateX(-50%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function formatTime(timestamp) {
    if (!timestamp) return "Just now";
    return timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function showScreen(screenName) {
    ['chats', 'search', 'profile', 'publicProfile', 'dm'].forEach(key => {
        if (DOM.screens[key]) {
            DOM.screens[key].classList.remove('active');
            DOM.screens[key].style.display = 'none';
        }
    });

    Object.values(DOM.nav).forEach(btn => {
        if (btn) btn.classList.remove('active');
    });

    if (DOM.screens[screenName]) {
        DOM.screens[screenName].classList.add('active');
        DOM.screens[screenName].style.display = 'flex';
    }

    if (DOM.nav[screenName]) {
        DOM.nav[screenName].classList.add('active');
    }

    if (DOM.settingsIcon) {
        DOM.settingsIcon.style.display = (screenName === 'profile') ? 'flex' : 'none';
    }
    
    if (['chats', 'search', 'profile'].includes(screenName)) {
        if (DOM.header) DOM.header.style.display = 'flex';
        if (DOM.bottomNav) DOM.bottomNav.style.display = 'flex';
    }
}

// ============================================================================
// 6. AUTHENTICATION & INITIALIZATION FLOW
// ============================================================================

if (DOM.auth.toggleModeBtn) {
    DOM.auth.toggleModeBtn.addEventListener('click', () => {
        AppState.isSignUpMode = !AppState.isSignUpMode;
        DOM.auth.submitBtn.textContent = AppState.isSignUpMode ? "Create Account" : "Log In";
        DOM.auth.toggleModeBtn.textContent = AppState.isSignUpMode ? "Log In instead" : "Sign up";
    });
}

if (DOM.auth.loginForm) {
    DOM.auth.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = DOM.auth.emailInput.value.trim();
        const password = DOM.auth.passInput.value.trim();

        if (!email || password.length < 8) {
            return showToast("Invalid credentials provided.", "error");
        }

        DOM.auth.submitBtn.disabled = true;
        DOM.auth.submitBtn.textContent = "Authenticating...";

        try {
            if (AppState.isSignUpMode) {
                await createUserWithEmailAndPassword(auth, email, password);
                showToast("Account established successfully.", "success");
            } else {
                await signInWithEmailAndPassword(auth, email, password);
                showToast("Authentication successful.", "success");
            }
        } catch (error) {
            console.error("[Auth Error]", error);
            showToast(error.message, "error");
        } finally {
            DOM.auth.submitBtn.disabled = false;
            DOM.auth.submitBtn.textContent = AppState.isSignUpMode ? "Create Account" : "Log In";
        }
    });
}

if (DOM.auth.googleBtn) {
    DOM.auth.googleBtn.addEventListener('click', async () => {
        try {
            await signInWithPopup(auth, provider);
        } catch (error) {
            console.error("[OAuth Error]", error);
            showToast("OAuth flow interrupted.", "error");
        }
    });
}

onAuthStateChanged(auth, async (user) => {
    if (user) {
        AppState.currentUser = user;
        
        try {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            
            if (userDoc.exists()) {
                if (DOM.screens.auth) DOM.screens.auth.style.display = 'none';
                if (DOM.screens.setup) DOM.screens.setup.style.display = 'none';
                
                initCurrentUserProfileSync();
                initInboxSync();
                initGlobalUserSearchSync();
                
                showScreen('chats');
            } else {
                if (DOM.screens.auth) DOM.screens.auth.style.display = 'none';
                if (DOM.screens.setup) {
                    DOM.screens.setup.style.display = 'flex';
                    DOM.screens.setup.classList.add('active');
                }
            }
        } catch (err) {
            console.error("[Data Sync Error]", err);
            showToast("Failed to synchronize user data.", "error");
        }
    } else {
        AppState.currentUser = null;
        clearAllListeners();
        
        Object.values(DOM.screens).forEach(s => { if(s) s.style.display = 'none'; });
        if (DOM.screens.auth) {
            DOM.screens.auth.style.display = 'flex';
            DOM.screens.auth.classList.add('active');
        }
        if (DOM.header) DOM.header.style.display = 'none';
        if (DOM.bottomNav) DOM.bottomNav.style.display = 'none';
    }
});

function clearAllListeners() {
    Object.values(AppState.listeners).forEach(unsubscribe => {
        if (typeof unsubscribe === 'function') unsubscribe();
    });
    AppState.listeners = { profile: null, users: null, inbox: null, activeChat: null, publicProfile: null };
}

// ============================================================================
// 7. USER ONBOARDING (SETUP)
// ============================================================================

if (DOM.auth.setupForm) {
    DOM.auth.setupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const usernameInput = DOM.auth.setupUsername.value.trim().toLowerCase();
        
        if (usernameInput.length < 3) {
            return showToast("Username must be at least 3 characters.", "error");
        }

        try {
            const defaultName = AppState.currentUser.email ? AppState.currentUser.email.split('@')[0] : "New User";
            const finalUsername = usernameInput.startsWith('@') ? usernameInput : "@" + usernameInput;
            
            await setDoc(doc(db, "users", AppState.currentUser.uid), {
                uid: AppState.currentUser.uid,
                displayName: defaultName,
                email: AppState.currentUser.email || "Unknown",
                photoURL: "https://via.placeholder.com/150",
                username: finalUsername,
                bio: "Living in the Soul Society.",
                gender: "unspecified",
                dob: "",
                followers: [],
                following: [],
                createdAt: serverTimestamp()
            });

            showToast("Profile initialized successfully.", "success");
            
            if (DOM.screens.setup) DOM.screens.setup.style.display = 'none';
            
            initCurrentUserProfileSync();
            initInboxSync();
            initGlobalUserSearchSync();
            showScreen('chats');

        } catch (error) {
            console.error("[Onboarding Error]", error);
            showToast("Failed to initialize profile.", "error");
        }
    });
}

// ============================================================================
// 8. CURRENT USER PROFILE MANAGEMENT
// ============================================================================

function initCurrentUserProfileSync() {
    if (AppState.listeners.profile) AppState.listeners.profile();
    
    const userRef = doc(db, "users", AppState.currentUser.uid);
    AppState.listeners.profile = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            
            if (DOM.profile.headerName) DOM.profile.headerName.textContent = data.displayName || "Unknown User";
            if (DOM.profile.headerHandle) DOM.profile.headerHandle.textContent = data.username || "@unknown";
            if (DOM.profile.headerBio) DOM.profile.headerBio.textContent = data.bio || "";
            if (DOM.profile.avatarDisplay) DOM.profile.avatarDisplay.src = data.photoURL || "https://via.placeholder.com/150";
            
            if (DOM.profile.statFollowers) DOM.profile.statFollowers.textContent = (data.followers || []).length;
            if (DOM.profile.statFollowing) DOM.profile.statFollowing.textContent = (data.following || []).length;

            if (DOM.profile.inputName) DOM.profile.inputName.value = data.displayName || "";
            if (DOM.profile.inputUsername) DOM.profile.inputUsername.value = (data.username || "").replace('@', '');
            if (DOM.profile.inputBio) DOM.profile.inputBio.value = data.bio || "";
            if (DOM.profile.inputGender) DOM.profile.inputGender.value = data.gender || "unspecified";
            if (DOM.profile.inputDob) DOM.profile.inputDob.value = data.dob || "";
            if (DOM.profile.inputPhoto) DOM.profile.inputPhoto.value = data.photoURL || "";
        }
    });
}

if (DOM.profile.editBtn) {
    DOM.profile.editBtn.addEventListener('click', () => {
        if (!DOM.profile.editSection) return;
        const isHidden = DOM.profile.editSection.style.display === 'none';
        
        DOM.profile.editSection.style.display = isHidden ? 'block' : 'none';
        DOM.profile.editBtn.textContent = isHidden ? "Cancel Editing" : "Edit Profile";
        
        if (isHidden) {
            DOM.profile.editBtn.classList.remove('btn-secondary');
            DOM.profile.editBtn.classList.add('btn-primary');
            DOM.profile.editBtn.style.backgroundColor = "var(--danger)";
        } else {
            DOM.profile.editBtn.classList.add('btn-secondary');
            DOM.profile.editBtn.classList.remove('btn-primary');
            DOM.profile.editBtn.style.backgroundColor = "";
        }
    });
}

if (DOM.profile.cancelBtn) {
    DOM.profile.cancelBtn.addEventListener('click', () => {
        if (DOM.profile.editSection) DOM.profile.editSection.style.display = 'none';
        if (DOM.profile.editBtn) {
            DOM.profile.editBtn.textContent = "Edit Profile";
            DOM.profile.editBtn.classList.add('btn-secondary');
            DOM.profile.editBtn.style.backgroundColor = "";
        }
    });
}

if (DOM.profile.form) {
    DOM.profile.form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const newName = DOM.profile.inputName.value.trim();
        let newUsername = DOM.profile.inputUsername.value.trim().toLowerCase();
        const newBio = DOM.profile.inputBio ? DOM.profile.inputBio.value.trim() : "";
        const newGender = DOM.profile.inputGender.value;
        const newDob = DOM.profile.inputDob.value;
        const newPhoto = DOM.profile.inputPhoto.value.trim();

        if (newName.length < 2) return showToast("Name requires at least 2 characters.", "error");
        if (newUsername.length < 3) return showToast("Username requires at least 3 characters.", "error");
        if (!newUsername.startsWith('@')) newUsername = '@' + newUsername;

        if (DOM.profile.saveBtn) {
            DOM.profile.saveBtn.textContent = "Saving...";
            DOM.profile.saveBtn.disabled = true;
        }

        try {
            const userRef = doc(db, "users", AppState.currentUser.uid);
            await updateDoc(userRef, {
                displayName: newName,
                username: newUsername,
                bio: newBio,
                gender: newGender,
                dob: newDob,
                photoURL: newPhoto || "https://via.placeholder.com/150"
            });

            showToast("Profile settings updated.", "success");
            
            if (DOM.profile.editSection) DOM.profile.editSection.style.display = 'none';
            if (DOM.profile.editBtn) {
                DOM.profile.editBtn.textContent = "Edit Profile";
                DOM.profile.editBtn.classList.add('btn-secondary');
                DOM.profile.editBtn.style.backgroundColor = "";
            }

        } catch (error) {
            console.error("[Update Error]", error);
            showToast("Update failed. Verify network connection.", "error");
        } finally {
            if (DOM.profile.saveBtn) {
                DOM.profile.saveBtn.textContent = "Save Changes";
                DOM.profile.saveBtn.disabled = false;
            }
        }
    });
}

// ============================================================================
// 9. PUBLIC PROFILE VIEWING LOGIC
// ============================================================================

function openPublicProfile(userData) {
    if (!DOM.screens.publicProfile) return;
    
    AppState.viewingPublicProfileId = userData.uid;

    // Real-time listener for the public profile being viewed
    if (AppState.listeners.publicProfile) AppState.listeners.publicProfile();
    
    const publicUserRef = doc(db, "users", userData.uid);
    AppState.listeners.publicProfile = onSnapshot(publicUserRef, (docSnap) => {
        if(docSnap.exists()){
            const data = docSnap.data();
            
            if (DOM.publicProfile.headerUsername) DOM.publicProfile.headerUsername.textContent = data.username;
            if (DOM.publicProfile.avatar) DOM.publicProfile.avatar.src = data.photoURL || "https://via.placeholder.com/150";
            if (DOM.publicProfile.name) DOM.publicProfile.name.textContent = data.displayName;
            if (DOM.publicProfile.handle) DOM.publicProfile.handle.textContent = data.username;
            if (DOM.publicProfile.bio) DOM.publicProfile.bio.textContent = data.bio || "";
            
            const followers = data.followers || [];
            if (DOM.publicProfile.statFollowers) DOM.publicProfile.statFollowers.textContent = followers.length;
            if (DOM.publicProfile.statFollowing) DOM.publicProfile.statFollowing.textContent = (data.following || []).length;

            // Update Follow Button State
            if(DOM.publicProfile.followBtn) {
                const isFollowing = followers.includes(AppState.currentUser.uid);
                
                // Set button appearance based on follow state
                if (isFollowing) {
                    DOM.publicProfile.followBtn.textContent = "Following";
                    DOM.publicProfile.followBtn.classList.remove('btn-primary');
                    DOM.publicProfile.followBtn.classList.add('btn-secondary');
                } else {
                    DOM.publicProfile.followBtn.textContent = "Follow";
                    DOM.publicProfile.followBtn.classList.add('btn-primary');
                    DOM.publicProfile.followBtn.classList.remove('btn-secondary');
                }

                // Handle Follow/Unfollow Click
                // Clone to remove old listeners
                const newFollowBtn = DOM.publicProfile.followBtn.cloneNode(true);
                DOM.publicProfile.followBtn.parentNode.replaceChild(newFollowBtn, DOM.publicProfile.followBtn);
                DOM.publicProfile.followBtn = newFollowBtn;

                DOM.publicProfile.followBtn.addEventListener('click', async () => {
                    const currentUserRef = doc(db, "users", AppState.currentUser.uid);
                    const targetUserRef = doc(db, "users", data.uid);

                    DOM.publicProfile.followBtn.disabled = true;
                    try {
                        if (isFollowing) {
                            // Unfollow Logic
                            await updateDoc(currentUserRef, {
                                following: arrayRemove(data.uid)
                            });
                            await updateDoc(targetUserRef, {
                                followers: arrayRemove(AppState.currentUser.uid)
                            });
                        } else {
                            // Follow Logic
                            await updateDoc(currentUserRef, {
                                following: arrayUnion(data.uid)
                            });
                            await updateDoc(targetUserRef, {
                                followers: arrayUnion(AppState.currentUser.uid)
                            });
                        }
                    } catch (err) {
                        console.error("Follow error:", err);
                        showToast("Action failed.", "error");
                    } finally {
                        DOM.publicProfile.followBtn.disabled = false;
                    }
                });
            }
        }
    });

    if (DOM.publicProfile.messageBtn) {
        const newBtn = DOM.publicProfile.messageBtn.cloneNode(true);
        DOM.publicProfile.messageBtn.parentNode.replaceChild(newBtn, DOM.publicProfile.messageBtn);
        DOM.publicProfile.messageBtn = newBtn;
        
        DOM.publicProfile.messageBtn.addEventListener('click', () => {
            DOM.screens.publicProfile.style.display = 'none';
            openDirectMessage(userData);
        });
    }

    DOM.screens.publicProfile.style.display = 'flex';
}

if (DOM.publicProfile.closeBtn) {
    DOM.publicProfile.closeBtn.addEventListener('click', () => {
        if (DOM.screens.publicProfile) DOM.screens.publicProfile.style.display = 'none';
        AppState.viewingPublicProfileId = null;
        if(AppState.listeners.publicProfile) {
            AppState.listeners.publicProfile();
            AppState.listeners.publicProfile = null;
        }
    });
}

// ============================================================================
// 10. INBOX (CHATS) LOGIC - REAL-TIME SORTING
// ============================================================================

function initInboxSync() {
    if (AppState.listeners.inbox) AppState.listeners.inbox();

    const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
    
    AppState.listeners.inbox = onSnapshot(q, async (snapshot) => {
        if (!DOM.chat.inboxContainer) return;
        
        const recentInteractions = new Map(); 
        
        snapshot.forEach((docSnap) => {
            const msg = docSnap.data();
            let otherUserId = null;

            if (msg.senderId === AppState.currentUser.uid) {
                otherUserId = msg.receiverId;
            } else if (msg.receiverId === AppState.currentUser.uid) {
                otherUserId = msg.senderId;
            }

            if (otherUserId && !recentInteractions.has(otherUserId)) {
                recentInteractions.set(otherUserId, msg.text);
            }
        });

        DOM.chat.inboxContainer.innerHTML = '';
        
        if (recentInteractions.size === 0) {
            if (DOM.chat.emptyState) DOM.chat.emptyState.style.display = 'flex';
            return;
        } else {
            if (DOM.chat.emptyState) DOM.chat.emptyState.style.display = 'none';
        }

        for (let [uid, lastMsg] of recentInteractions) {
            try {
                const userDoc = await getDoc(doc(db, "users", uid));
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    const div = document.createElement('div');
                    div.className = 'user-list-item';
                    div.innerHTML = `
                        <img src="${userData.photoURL}" class="avatar" alt="Avatar">
                        <div class="user-info">
                            <div class="user-name">${userData.displayName}</div>
                            <div class="user-subtext">${lastMsg}</div>
                        </div>
                    `;
                    div.addEventListener('click', () => openDirectMessage(userData));
                    DOM.chat.inboxContainer.appendChild(div);
                }
            } catch(e) {
                console.error("Inbox User Fetch Error", e);
            }
        }
    });
}

// ============================================================================
// 11. SEARCH DIRECTORY LOGIC
// ============================================================================

function initGlobalUserSearchSync() {
    if (AppState.listeners.users) AppState.listeners.users();

    const usersRef = collection(db, "users");
    AppState.listeners.users = onSnapshot(usersRef, (snapshot) => {
        if (!DOM.search.resultsContainer) return;
        DOM.search.resultsContainer.innerHTML = ''; 
        
        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.uid !== AppState.currentUser.uid) {
                const userElement = document.createElement('div');
                userElement.classList.add('user-list-item');
                userElement.innerHTML = `
                    <img src="${data.photoURL}" class="avatar" alt="Avatar">
                    <div class="user-info">
                        <div class="user-name">${data.displayName}</div>
                        <div class="user-subtext">${data.username}</div>
                    </div>
                `;
                userElement.addEventListener('click', () => openPublicProfile(data));
                DOM.search.resultsContainer.appendChild(userElement);
            }
        });
    });
}

if (DOM.search.input) {
    DOM.search.input.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const items = DOM.search.resultsContainer.querySelectorAll('.user-list-item');
        
        items.forEach(item => {
            const txt = item.textContent.toLowerCase();
            item.style.display = txt.includes(term) ? 'flex' : 'none';
        });
    });
}

// ============================================================================
// 12. REAL-TIME DIRECT MESSAGING (DM)
// ============================================================================

function openDirectMessage(targetUser) {
    AppState.currentChatUserId = targetUser.uid;
    
    if (DOM.chat.headerName) DOM.chat.headerName.textContent = targetUser.displayName;
    if (DOM.chat.headerAvatar) DOM.chat.headerAvatar.src = targetUser.photoURL;
    
    if (DOM.chat.infoBtn) {
        const newBtn = DOM.chat.infoBtn.cloneNode(true);
        DOM.chat.infoBtn.parentNode.replaceChild(newBtn, DOM.chat.infoBtn);
        DOM.chat.infoBtn = newBtn;
        DOM.chat.infoBtn.addEventListener('click', () => {
            openPublicProfile(targetUser);
        });
    }

    if (DOM.screens.dm) DOM.screens.dm.style.display = 'flex';
    
    initChatStream(targetUser.uid);
}

function initChatStream(otherUserId) {
    if (DOM.chat.msgHistory) DOM.chat.msgHistory.innerHTML = ""; 
    
    const messagesQuery = query(collection(db, "messages"), orderBy("createdAt", "asc"));
    
    if (AppState.listeners.activeChat) AppState.listeners.activeChat();

    AppState.listeners.activeChat = onSnapshot(messagesQuery, (snapshot) => {
        if (!DOM.chat.msgHistory) return;
        DOM.chat.msgHistory.innerHTML = ""; 
        
        snapshot.forEach((docSnap) => {
            const msg = docSnap.data();
            
            const isSentByMe = msg.senderId === AppState.currentUser.uid && msg.receiverId === otherUserId;
            const isSentByThem = msg.senderId === otherUserId && msg.receiverId === AppState.currentUser.uid;

            if (isSentByMe || isSentByThem) {
                const bubble = document.createElement('div');
                bubble.classList.add('message-wrapper', isSentByMe ? 'sent' : 'received');
                const timeString = formatTime(msg.createdAt);
                
                bubble.innerHTML = `
                    <div class="message-bubble">${msg.text}</div>
                    <span class="message-time">${timeString}</span>
                `;
                DOM.chat.msgHistory.appendChild(bubble);
            }
        });
        
        DOM.chat.msgHistory.scrollTop = DOM.chat.msgHistory.scrollHeight;
    });
}

if (DOM.chat.form) {
    DOM.chat.form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = DOM.chat.input?.value.trim();
        if (!text || !AppState.currentChatUserId) return;

        try {
            await addDoc(collection(db, "messages"), {
                text: text,
                senderId: AppState.currentUser.uid,
                receiverId: AppState.currentChatUserId,
                createdAt: serverTimestamp()
            });
            if(DOM.chat.input) DOM.chat.input.value = ""; 
        } catch (error) {
            console.error("Message Transmission Failed", error);
            showToast("Failed to deliver message.", "error");
        }
    });
}

if (DOM.chat.backBtn) {
    DOM.chat.backBtn.addEventListener('click', () => {
        if (DOM.screens.dm) DOM.screens.dm.style.display = 'none';
        AppState.currentChatUserId = null;
        if(AppState.listeners.activeChat) AppState.listeners.activeChat(); 
    });
}

// ============================================================================
// 13. SYSTEM ROUTING & HARDWARE INTEGRATIONS
// ============================================================================

if (DOM.nav.chats) DOM.nav.chats.addEventListener('click', () => showScreen('chats'));
if (DOM.nav.search) DOM.nav.search.addEventListener('click', () => showScreen('search'));
if (DOM.nav.profile) {
    DOM.nav.profile.addEventListener('click', () => {
        showScreen('profile');
        if (DOM.profile.editSection) DOM.profile.editSection.style.display = 'none';
        if (DOM.profile.editBtn) {
            DOM.profile.editBtn.textContent = "Edit Profile";
            DOM.profile.editBtn.classList.add('btn-secondary');
            DOM.profile.editBtn.style.backgroundColor = "";
        }
    });
}

// Header settings icon triggers the settings menu
if (DOM.settingsIcon) {
    DOM.settingsIcon.addEventListener('click', () => {
        if (DOM.screens.settings) DOM.screens.settings.classList.add('open');
    });
}

if (DOM.settings.closeBtn) {
    DOM.settings.closeBtn.addEventListener('click', () => {
        if (DOM.screens.settings) DOM.screens.settings.classList.remove('open');
    });
}

if (DOM.auth.logoutBtn) {
    DOM.auth.logoutBtn.addEventListener('click', () => {
        signOut(auth).then(() => {
            if (DOM.screens.settings) DOM.screens.settings.classList.remove('open');
            if (DOM.auth.loginForm) DOM.auth.loginForm.reset(); 
            showToast("Logged out successfully.", "info");
        });
    });
}

if (DOM.settings.darkModeToggle) {
    DOM.settings.darkModeToggle.addEventListener('change', (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        const metaColor = e.target.checked ? '#000000' : '#ffffff';
        
        document.documentElement.setAttribute('data-theme', theme);
        const metaTag = document.getElementById('theme-color-meta');
        if (metaTag) metaTag.setAttribute('content', metaColor);
    });

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        DOM.settings.darkModeToggle.checked = true;
        document.documentElement.setAttribute('data-theme', 'dark');
        const metaTag = document.getElementById('theme-color-meta');
        if (metaTag) metaTag.setAttribute('content', '#000000');
    }
}

window.addEventListener('offline', () => {
    if (DOM.offlineBanner) DOM.offlineBanner.style.display = 'block';
    showToast("Connection lost. Entering offline mode.", "error");
});

window.addEventListener('online', () => {
    if (DOM.offlineBanner) DOM.offlineBanner.style.display = 'none';
    showToast("Connection restored.", "success");
});