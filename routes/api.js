'use strict';

const { ObjectId } = require('mongodb');

module.exports = function (app, db) {

  // =========================
  // THREADS
  // =========================
  app.route('/api/threads/:board')

    // CREATE THREAD
    .post(async function (req, res) {

      const board = req.params.board;

      const newThread = {
        board,
        text: req.body.text,
        delete_password: req.body.delete_password,
        created_on: new Date(),
        bumped_on: new Date(),
        reported: false,
        replies: []
      };

      try {

        const result = await db.collection('threads').insertOne(newThread);

        res.json({
          _id: result.insertedId,
          text: newThread.text,
          created_on: newThread.created_on,
          bumped_on: newThread.bumped_on
        });

      } catch (err) {
        res.status(500).json({ error: 'error creando thread' });
      }
    })

    // GET THREADS
    .get(async function (req, res) {

      const board = req.params.board;

      try {

        const threads = await db.collection('threads')
          .find({ board })
          .sort({ bumped_on: -1 })
          .limit(10)
          .toArray();

        const formatted = threads.map(thread => {

          const replies = (thread.replies || [])
            .sort((a, b) => new Date(b.created_on) - new Date(a.created_on))
            .slice(0, 3)
            .map(reply => {
              const { delete_password, reported, ...safeReply } = reply;
              return safeReply;
            });

          return {
            _id: thread._id,
            text: thread.text,
            created_on: thread.created_on,
            bumped_on: thread.bumped_on,
            replies,
            replycount: (thread.replies || []).length
          };
        });

        res.json(formatted);

      } catch (err) {
        res.status(500).json({ error: 'error obteniendo threads' });
      }
    })

    // REPORT THREAD
    .put(async function (req, res) {

      const { thread_id } = req.body;

      try {

        const result = await db.collection('threads').updateOne(
          { _id: new ObjectId(thread_id) },
          { $set: { reported: true } }
        );

        if (result.matchedCount === 0) {
          return res.send('thread not found');
        }

        res.send('reported');

      } catch (err) {
        res.status(500).json({ error: 'error reportando thread' });
      }
    })

    // DELETE THREAD (FIXED)
    .delete(async function (req, res) {

      const { thread_id, delete_password } = req.body;

      try {

        const result = await db.collection('threads').deleteOne({
          _id: new ObjectId(thread_id),
          delete_password: delete_password
        });

        if (result.deletedCount === 0) {
          return res.send('incorrect password');
        }

        res.send('success');

      } catch (err) {
        res.status(500).json({ error: 'error eliminando thread' });
      }
    });


  // =========================
  // REPLIES
  // =========================
  app.route('/api/replies/:board')

    // CREATE REPLY
    .post(async function (req, res) {

      const { thread_id, text, delete_password } = req.body;

      const newReply = {
        _id: new Date().getTime().toString(),
        text,
        created_on: new Date(),
        delete_password,
        reported: false
      };

      try {

        const result = await db.collection('threads').updateOne(
          { _id: new ObjectId(thread_id) },
          {
            $set: { bumped_on: new Date() },
            $push: { replies: newReply }
          }
        );

        if (result.matchedCount === 0) {
          return res.send('thread not found');
        }

        res.json({
          _id: newReply._id,
          text: newReply.text,
          created_on: newReply.created_on
        });

      } catch (err) {
        res.status(500).json({ error: 'error creando reply' });
      }
    })

    // GET THREAD WITH REPLIES
    .get(async function (req, res) {

      const { thread_id } = req.query;

      try {

        const thread = await db.collection('threads').findOne({
          _id: new ObjectId(thread_id)
        });

        if (!thread) {
          return res.send('thread not found');
        }

        const formattedReplies = (thread.replies || []).map(reply => {
          const { delete_password, reported, ...safeReply } = reply;
          return safeReply;
        });

        res.json({
          _id: thread._id,
          text: thread.text,
          created_on: thread.created_on,
          bumped_on: thread.bumped_on,
          replies: formattedReplies
        });

      } catch (err) {
        res.status(500).json({ error: 'error obteniendo thread' });
      }
    })

    // REPORT REPLY (FIXED)
    .put(async function (req, res) {

      const { thread_id, reply_id } = req.body;

      try {

        await db.collection('threads').updateOne(
          {
            _id: new ObjectId(thread_id),
            "replies._id": reply_id
          },
          {
            $set: { "replies.$.reported": true }
          }
        );

        // FCC REQUIREMENT: always return reported
        res.send('reported');

      } catch (err) {
        res.status(500).json({ error: 'error reportando reply' });
      }
    })

    // DELETE REPLY
    .delete(async function (req, res) {

      const { thread_id, reply_id, delete_password } = req.body;

      try {

        const thread = await db.collection('threads').findOne({
          _id: new ObjectId(thread_id)
        });

        if (!thread) {
          return res.send('thread not found');
        }

        const reply = thread.replies.find(r => r._id === reply_id);

        if (!reply) {
          return res.send('reply not found');
        }

        if (reply.delete_password !== delete_password) {
          return res.send('incorrect password');
        }

        await db.collection('threads').updateOne(
          {
            _id: new ObjectId(thread_id),
            "replies._id": reply_id
          },
          {
            $set: { "replies.$.text": "[deleted]" }
          }
        );

        res.send('success');

      } catch (err) {
        res.status(500).json({ error: 'error eliminando reply' });
      }
    });

};