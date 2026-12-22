'use client'

import { addRating } from '@/lib/features/rating/ratingSlice';
import { Star, XIcon } from 'lucide-react';
import React, { useState } from 'react'
import toast from 'react-hot-toast';
import { useDispatch } from 'react-redux';

const RatingModal = ({ ratingModal, setRatingModal }) => {

    const dispatch = useDispatch();
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');

    const handleSubmit = async () => {
        if (rating < 1 || rating > 5) {
            throw new Error('Please select a star rating');
        }
        if (review.trim().length < 5) {
            throw new Error('Please write a short review (at least 5 characters)');
        }

        let userId = 'user_demo_1';
        try {
            const saved = JSON.parse(localStorage.getItem('gocart_user') || 'null');
            if (saved?.id) userId = saved.id;
        } catch {
            // ignore
        }

        try {
            await fetch('/api/ratings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    productId: ratingModal.productId,
                    orderId: ratingModal.orderId,
                    rating,
                    review: review.trim(),
                }),
            });
        } catch {
            // allow local Redux update even if MySQL is not connected yet
        }

        dispatch(addRating({
            orderId: ratingModal.orderId,
            productId: ratingModal.productId,
            rating,
            review: review.trim(),
        }));
        setRatingModal(null);
    }

    return (
        <div className='fixed inset-0 z-120 flex items-center justify-center bg-black/10'>
            <div className='bg-white p-8 rounded-lg shadow-lg w-96 relative'>
                <button onClick={() => setRatingModal(null)} className='absolute top-3 right-3 text-gray-500 hover:text-gray-700'>
                    <XIcon size={20} />
                </button>
                <h2 className='text-xl font-medium text-slate-600 mb-4'>Rate Product</h2>
                <div className='flex items-center justify-center mb-4'>
                    {Array.from({ length: 5 }, (_, i) => (
                        <Star
                            key={i}
                            className={`size-8 cursor-pointer ${rating > i ? "text-green-400 fill-current" : "text-gray-300"}`}
                            onClick={() => setRating(i + 1)}
                        />
                    ))}
                </div>
                <textarea
                    className='w-full p-2 border border-gray-300 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-green-400'
                    placeholder='Write your review'
                    rows='4'
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                ></textarea>
                <button onClick={() => toast.promise(handleSubmit(), { loading: 'Submitting...', success: 'Thanks for your review!', error: (err) => err.message })} className='w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition'>
                    Submit Rating
                </button>
            </div>
        </div>
    )
}

export default RatingModal
