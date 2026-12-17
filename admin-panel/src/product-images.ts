
import { auth, db } from './firebase';
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from 'firebase/firestore';

const CLOUD_NAME = 'gdwgi6w5';
const UPLOAD_PRESET = 'aquacare_products';

const loginPanel = document.getElementById('loginPanel')!;
const loginForm = document.getElementById('loginForm') as HTMLFormElement;
const loginStatus = document.getElementById('loginStatus')!;
const dashboard = document.getElementById('dashboard')!;
const productsContainer = document.getElementById('products')!;
const welcome = document.getElementById('welcome')!;
const count = document.getElementById('count')!;
const logoutButton = document.getElementById('logoutButton')!;

type ProductData = {
  name?: string;
  category?: string;
  price?: number;
  image?: string;
};

function showLogin(message = '') {
  loginPanel.hidden = false;
  dashboard.hidden = true;
  loginStatus.textContent = message;
}

async function loadProducts() {
  productsContainer.replaceChildren();
  count.textContent = 'Loading products...';

  const snapshot = await getDocs(collection(db, 'products'));

  count.textContent = `${snapshot.size} products found in Firestore`;

  snapshot.forEach((productDocument) => {
    const product = productDocument.data() as ProductData;
    const productId = productDocument.id;

    const card = document.createElement('div');
    card.className = 'product';

    const preview = document.createElement('img');
    preview.alt = product.name || 'Product image';
    preview.src = product.image || '';
    preview.style.display = product.image ? 'block' : 'none';

    const details = document.createElement('div');
    details.className = 'details';

    const heading = document.createElement('h3');
    heading.textContent = product.name || 'Unnamed product';

    const category = document.createElement('p');
    category.className = 'muted';
    category.textContent = `Category: ${product.category || 'Not specified'}`;

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/jpeg,image/png,image/webp';

    const uploadButton = document.createElement('button');
    uploadButton.textContent = 'Upload image';

    const status = document.createElement('p');
    status.className = 'status';

    uploadButton.addEventListener('click', async () => {
      const file = fileInput.files?.[0];

      if (!file) {
        status.textContent = 'Please select an image first.';
        return;
      }

      if (!file.type.startsWith('image/')) {
        status.textContent = 'Please select a valid image.';
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        status.textContent = 'Image must be smaller than 5 MB.';
        return;
      }

      uploadButton.disabled = true;
      status.textContent = 'Uploading image...';

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', UPLOAD_PRESET);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
          {
            method: 'POST',
            body: formData,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.secure_url) {
          throw new Error(result.error?.message || 'Cloudinary upload failed.');
        }

        await updateDoc(doc(db, 'products', productId), {
          image: result.secure_url,
        });

        preview.src = result.secure_url;
        preview.style.display = 'block';
        status.textContent = 'Image uploaded and saved to Firestore!';
        fileInput.value = '';
      } catch (error) {
        console.error(error);
        status.textContent =
          error instanceof Error ? error.message : 'Upload failed.';
      } finally {
        uploadButton.disabled = false;
      }
    });

    details.append(heading, category, fileInput, uploadButton, status);
    card.append(preview, details);
    productsContainer.append(card);
  });
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    showLogin();
    return;
  }

  try {
    const userDocument = await getDoc(doc(db, 'users', user.uid));

    if (!userDocument.exists() || userDocument.data().role !== 'admin') {
      await signOut(auth);
      showLogin('This page is only available to administrators.');
      return;
    }

    loginPanel.hidden = true;
    dashboard.hidden = false;
    welcome.textContent = `Logged in as ${user.email || 'Admin'}`;

    await loadProducts();
  } catch (error) {
    console.error(error);
    showLogin('Unable to load products. Please check your Firebase rules.');
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = (document.getElementById('email') as HTMLInputElement).value;
  const password = (document.getElementById('password') as HTMLInputElement).value;

  loginStatus.textContent = 'Signing in...';

  try {
    await signInWithEmailAndPassword(auth, email, password);
    loginStatus.textContent = '';
  } catch (error) {
    loginStatus.textContent =
      error instanceof Error ? error.message : 'Login failed.';
  }
});

logoutButton.addEventListener('click', async () => {
  await signOut(auth);
});
