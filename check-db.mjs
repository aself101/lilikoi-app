#!/usr/bin/env node

import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('🔍 Checking database...\n')

  const users = await db.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          locations: true,
          harvests: true
        }
      }
    }
  })

  console.log(`Found ${users.length} user(s):\n`)

  users.forEach(user => {
    console.log(`ID: ${user.id}`)
    console.log(`Email: ${user.email}`)
    console.log(`Name: ${user.name || '(none)'}`)
    console.log(`Role: ${user.role}`)
    console.log(`Created: ${user.createdAt}`)
    console.log(`Locations: ${user._count.locations}`)
    console.log(`Harvests: ${user._count.harvests}`)
    console.log('---')
  })

  await db.$disconnect()
}

main().catch(console.error)
