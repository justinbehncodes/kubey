'use client'

import { motion } from 'framer-motion'
import { Star, Quote, MessageSquarePlus } from 'lucide-react'
import Link from 'next/link'

interface Testimonial {
  quote: string
  author: string
  role: string
  company: string
  rating: number
}

// Add real testimonials here as they come in
const testimonials: Testimonial[] = [
  // Example format:
  // {
  //   quote: "Your testimonial here...",
  //   author: "Your Name",
  //   role: "Your Role",
  //   company: "Your Company",
  //   rating: 5,
  // },
]

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'
          }`}
        />
      ))}
    </div>
  )
}

export function Testimonials() {
  // Don't render if no testimonials yet
  if (testimonials.length === 0) {
    return (
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              What Engineers Are Saying
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Be the first to share your experience with Kubey
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-12 flex justify-center"
          >
            <Link
              href="https://github.com/justinbehncodes/kubey/discussions"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center rounded-xl border-2 border-dashed border-border bg-card/50 p-8 transition-all hover:border-primary/50 hover:bg-card"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
                <MessageSquarePlus className="h-8 w-8 text-primary" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">Share Your Experience</h3>
              <p className="mt-2 max-w-xs text-center text-sm text-muted-foreground">
                Using Kubey? We&apos;d love to hear your feedback on GitHub Discussions.
              </p>
            </Link>
          </motion.div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Loved by Platform Teams
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            See what engineers are saying about Kubey
          </p>
        </motion.div>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative rounded-xl border border-border bg-card p-6"
            >
              {/* Quote icon */}
              <Quote className="absolute -top-3 -left-3 h-8 w-8 text-primary/20" />

              {/* Rating */}
              <div className="mb-4">
                <StarRating rating={testimonial.rating} />
              </div>

              {/* Quote */}
              <blockquote className="text-foreground">
                &ldquo;{testimonial.quote}&rdquo;
              </blockquote>

              {/* Author */}
              <div className="mt-6 border-t border-border pt-4">
                <div className="font-semibold text-foreground">{testimonial.author}</div>
                <div className="text-sm text-muted-foreground">
                  {testimonial.role} at {testimonial.company}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Link to share feedback */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 text-center"
        >
          <Link
            href="https://github.com/justinbehncodes/kubey/discussions"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            Share your experience on GitHub Discussions
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
